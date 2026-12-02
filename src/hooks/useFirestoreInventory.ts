import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SHOP_SETTINGS,
  INITIAL_PRODUCTS,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
} from '../data/seedInventory';
import { db } from '../firebase';
import {
  Product,
  ProductFormValues,
  ShopSettings,
  StockTransaction,
  Supplier,
  TransactionFormValues,
  UserProfile,
} from '../types/inventory';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';

function timestampToIso(value: unknown, fallback?: string): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return fallback ?? new Date().toISOString();
}

interface UseFirestoreInventoryArgs {
  user: User | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  isRealAdmin: boolean;
}

export function useFirestoreInventory({
  user,
  authReady,
  userProfile,
  isRealAdmin,
}: UseFirestoreInventoryArgs) {
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<StockTransaction[]>([]);
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [loading, setLoading] = useState(true);
  const seededRef = useRef(false);

  const canAccessData = Boolean(
    authReady && user && (!userProfile || userProfile.status === 'active'),
  );

  // Seed initial demo shop catalog once when an Admin logs into an empty database
  useEffect(() => {
    if (!canAccessData || !user || !isRealAdmin || seededRef.current) return;
    seededRef.current = true;

    const seedIfEmpty = async () => {
      try {
        const existingProducts = await getDocs(
          query(collection(db, 'products'), where('shopId', '==', 'main')),
        );
        if (!existingProducts.empty) return;

        const batch = writeBatch(db);

        batch.set(doc(db, 'shops', 'main'), {
          shopName: DEFAULT_SHOP_SETTINGS.shopName.slice(0, 120),
          ownerName: DEFAULT_SHOP_SETTINGS.ownerName.slice(0, 120),
          location: DEFAULT_SHOP_SETTINGS.location.slice(0, 160),
          currencySymbol: DEFAULT_SHOP_SETTINGS.currencySymbol,
          defaultReorderLevel: DEFAULT_SHOP_SETTINGS.defaultReorderLevel,
          updatedBy: user.uid,
          updatedAt: serverTimestamp(),
        });

        for (const sup of INITIAL_SUPPLIERS) {
          batch.set(doc(db, 'suppliers', sup.id), {
            shopId: 'main',
            name: sup.name.slice(0, 120),
            contactPerson: sup.contactPerson.slice(0, 120),
            phone: sup.phone.slice(0, 40),
            email: sup.email.slice(0, 254),
            address: sup.address.slice(0, 240),
            leadTimeDays: sup.leadTimeDays,
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const prod of INITIAL_PRODUCTS) {
          batch.set(doc(db, 'products', prod.id), {
            shopId: 'main',
            sku: prod.sku.slice(0, 40),
            name: prod.name.slice(0, 140),
            category: prod.category.slice(0, 80),
            unit: prod.unit.slice(0, 30),
            costPrice: prod.costPrice,
            sellingPrice: prod.sellingPrice,
            quantity: prod.quantity,
            reorderLevel: prod.reorderLevel,
            supplierId: prod.supplierId.slice(0, 128),
            createdBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        // Seed only transactions whose newStock matches current seeded product stock
        const productById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
        const seenProduct = new Set<string>();
        for (const txn of INITIAL_TRANSACTIONS) {
          const prod = productById.get(txn.productId);
          if (!prod || seenProduct.has(txn.productId)) continue;
          if (prod.quantity !== txn.newStock) continue;
          seenProduct.add(txn.productId);

          batch.set(doc(db, 'transactions', txn.id), {
            shopId: 'main',
            type: txn.type,
            productId: txn.productId,
            productName: txn.productName.slice(0, 140),
            productSku: txn.productSku.slice(0, 40),
            quantity: txn.quantity,
            unitPrice: txn.unitPrice,
            totalAmount: txn.totalAmount,
            previousStock: txn.previousStock,
            newStock: txn.newStock,
            partyName: txn.partyName.slice(0, 120),
            referenceNo: txn.referenceNo.slice(0, 60),
            note: txn.note.slice(0, 240),
            recordedBy: user.uid,
            recordedByName: (user.displayName || 'Shop Admin').slice(0, 120),
            timestamp: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'products');
      }
    };

    void seedIfEmpty();
  }, [canAccessData, user, isRealAdmin]);

  // Real-time listeners attached ONLY when authenticated
  useEffect(() => {
    if (!canAccessData) {
      setProducts([]);
      setSuppliers([]);
      setTransactions([]);
      setSettings(DEFAULT_SHOP_SETTINGS);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubShop = onSnapshot(
      doc(db, 'shops', 'main'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setSettings({
            shopName: d.shopName,
            ownerName: d.ownerName,
            location: d.location,
            currencySymbol: d.currencySymbol,
            defaultReorderLevel: d.defaultReorderLevel,
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, 'shops/main'),
    );

    const unsubSuppliers = onSnapshot(
      query(collection(db, 'suppliers'), where('shopId', '==', 'main')),
      (snapshot) => {
        const list: Supplier[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            shopId: data.shopId,
            name: data.name,
            contactPerson: data.contactPerson,
            phone: data.phone,
            email: data.email,
            address: data.address,
            leadTimeDays: data.leadTimeDays,
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setSuppliers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'suppliers'),
    );

    const unsubProducts = onSnapshot(
      query(collection(db, 'products'), where('shopId', '==', 'main')),
      (snapshot) => {
        const list: Product[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            shopId: data.shopId,
            sku: data.sku,
            name: data.name,
            category: data.category,
            unit: data.unit,
            costPrice: data.costPrice,
            sellingPrice: data.sellingPrice,
            quantity: data.quantity,
            reorderLevel: data.reorderLevel,
            supplierId: data.supplierId,
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        list.sort((a, b) => a.name.localeCompare(b.name));
        setProducts(list);
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'products'),
    );

    const unsubTransactions = onSnapshot(
      query(collection(db, 'transactions'), where('shopId', '==', 'main')),
      (snapshot) => {
        const list: StockTransaction[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            shopId: data.shopId,
            type: data.type,
            productId: data.productId,
            productName: data.productName,
            productSku: data.productSku,
            quantity: data.quantity,
            unitPrice: data.unitPrice,
            totalAmount: data.totalAmount,
            previousStock: data.previousStock,
            newStock: data.newStock,
            partyName: data.partyName,
            referenceNo: data.referenceNo,
            note: data.note,
            recordedBy: data.recordedBy,
            recordedByName: data.recordedByName,
            timestamp: timestampToIso(data.timestamp),
          };
        });
        list.sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );
        setTransactions(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'transactions'),
    );

    return () => {
      unsubShop();
      unsubSuppliers();
      unsubProducts();
      unsubTransactions();
    };
  }, [canAccessData]);

  const addProduct = useCallback(
    async (values: ProductFormValues) => {
      if (!user) return;
      const productId = `prod-${Date.now()}`;
      const productRef = doc(db, 'products', productId);
      const qty = Math.max(0, Math.floor(values.quantity));
      const supplier = suppliers.find((s) => s.id === values.supplierId);

      try {
        const batch = writeBatch(db);
        batch.set(productRef, {
          shopId: 'main',
          sku: values.sku.trim().toUpperCase().slice(0, 40),
          name: values.name.trim().slice(0, 140),
          category: values.category.trim().slice(0, 80),
          unit: (values.unit.trim() || 'units').slice(0, 30),
          costPrice: Math.max(0, Number(values.costPrice) || 0),
          sellingPrice: Math.max(0, Number(values.sellingPrice) || 0),
          quantity: qty,
          reorderLevel: Math.max(0, Math.floor(values.reorderLevel)),
          supplierId: (values.supplierId || '').slice(0, 128),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (qty > 0) {
          const txnId = `txn-${Date.now()}`;
          batch.set(doc(db, 'transactions', txnId), {
            shopId: 'main',
            type: 'purchase',
            productId,
            productName: values.name.trim().slice(0, 140),
            productSku: values.sku.trim().toUpperCase().slice(0, 40),
            quantity: qty,
            unitPrice: Math.max(0, Number(values.costPrice) || 0),
            totalAmount: qty * Math.max(0, Number(values.costPrice) || 0),
            previousStock: 0,
            newStock: qty,
            partyName: (supplier?.name || 'Opening Stock').slice(0, 120),
            referenceNo: `OPEN-${Math.floor(1000 + Math.random() * 9000)}`,
            note: 'Initial stock recorded on product creation',
            recordedBy: user.uid,
            recordedByName: (user.displayName || user.email || 'Admin').slice(0, 120),
            timestamp: serverTimestamp(),
          });
        }

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `products/${productId}`);
      }
    },
    [user, suppliers],
  );

  const updateProduct = useCallback(async (productId: string, values: ProductFormValues) => {
    try {
      await updateDoc(doc(db, 'products', productId), {
        sku: values.sku.trim().toUpperCase().slice(0, 40),
        name: values.name.trim().slice(0, 140),
        category: values.category.trim().slice(0, 80),
        unit: (values.unit.trim() || 'units').slice(0, 30),
        costPrice: Math.max(0, Number(values.costPrice) || 0),
        sellingPrice: Math.max(0, Number(values.sellingPrice) || 0),
        quantity: Math.max(0, Math.floor(values.quantity)),
        reorderLevel: Math.max(0, Math.floor(values.reorderLevel)),
        supplierId: (values.supplierId || '').slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${productId}`);
    }
  }, []);

  const deleteProduct = useCallback(async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  }, []);

  const recordTransaction = useCallback(
    async (
      values: TransactionFormValues,
    ): Promise<{ ok: boolean; error?: string; newStock?: number; productName?: string }> => {
      if (!user) {
        return { ok: false, error: 'You must be signed in to record a transaction.' };
      }

      const target = products.find((p) => p.id === values.productId);
      if (!target) {
        return { ok: false, error: 'Selected product could not be found.' };
      }

      const qty = Math.floor(values.quantity);
      if (qty <= 0) {
        return { ok: false, error: 'Quantity must be greater than zero.' };
      }

      if (values.type === 'sale' && qty > target.quantity) {
        return {
          ok: false,
          error: `Insufficient stock. Only ${target.quantity} ${target.unit} available for ${target.name}.`,
        };
      }

      const previousStock = target.quantity;
      const newStock =
        values.type === 'purchase' ? previousStock + qty : previousStock - qty;

      const txnId = `txn-${Date.now()}`;
      const unitPrice = Math.max(0, Number(values.unitPrice) || 0);
      const party = (
        values.partyName.trim() ||
        (values.type === 'sale' ? 'Walk-in Counter Sale' : 'Supplier Restock')
      ).slice(0, 120);
      const referenceNo = (
        values.referenceNo.trim() ||
        `${values.type === 'sale' ? 'INV' : 'PO'}-${Math.floor(1000 + Math.random() * 9000)}`
      ).slice(0, 60);

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'products', target.id), {
          quantity: newStock,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'transactions', txnId), {
          shopId: 'main',
          type: values.type,
          productId: target.id,
          productName: target.name.slice(0, 140),
          productSku: target.sku.slice(0, 40),
          quantity: qty,
          unitPrice,
          totalAmount: qty * unitPrice,
          previousStock,
          newStock,
          partyName: party,
          referenceNo,
          note: values.note.trim().slice(0, 240),
          recordedBy: user.uid,
          recordedByName: (
            userProfile?.displayName ||
            user.displayName ||
            user.email ||
            'Staff'
          ).slice(0, 120),
          timestamp: serverTimestamp(),
        });
        await batch.commit();

        return { ok: true, newStock, productName: target.name };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `transactions/${txnId}`);
      }
    },
    [user, userProfile, products],
  );

  const addSupplier = useCallback(
    async (supplierData: Omit<Supplier, 'id'>) => {
      if (!user) return;
      const supplierId = `sup-${Date.now()}`;
      try {
        await setDoc(doc(db, 'suppliers', supplierId), {
          shopId: 'main',
          name: supplierData.name.trim().slice(0, 120),
          contactPerson: (supplierData.contactPerson.trim() || 'Sales Desk').slice(0, 120),
          phone: supplierData.phone.trim().slice(0, 40),
          email: supplierData.email.trim().slice(0, 254),
          address: supplierData.address.trim().slice(0, 240),
          leadTimeDays: Math.max(1, Math.min(365, Math.floor(supplierData.leadTimeDays))),
          createdBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `suppliers/${supplierId}`);
      }
    },
    [user],
  );

  const updateSupplier = useCallback(
    async (supplierId: string, supplierData: Omit<Supplier, 'id'>) => {
      try {
        await updateDoc(doc(db, 'suppliers', supplierId), {
          name: supplierData.name.trim().slice(0, 120),
          contactPerson: (supplierData.contactPerson.trim() || 'Sales Desk').slice(0, 120),
          phone: supplierData.phone.trim().slice(0, 40),
          email: supplierData.email.trim().slice(0, 254),
          address: supplierData.address.trim().slice(0, 240),
          leadTimeDays: Math.max(1, Math.min(365, Math.floor(supplierData.leadTimeDays))),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `suppliers/${supplierId}`);
      }
    },
    [],
  );

  const deleteSupplier = useCallback(async (supplierId: string) => {
    try {
      await deleteDoc(doc(db, 'suppliers', supplierId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `suppliers/${supplierId}`);
    }
  }, []);

  const updateSettings = useCallback(
    async (nextSettings: ShopSettings) => {
      if (!user) return;
      try {
        await setDoc(
          doc(db, 'shops', 'main'),
          {
            shopName: (nextSettings.shopName.trim() || 'Smart Stock Shop').slice(0, 120),
            ownerName: (nextSettings.ownerName.trim() || 'Shop Owner').slice(0, 120),
            location: nextSettings.location.trim().slice(0, 160),
            currencySymbol: nextSettings.currencySymbol,
            defaultReorderLevel: Math.max(
              0,
              Math.min(100000, Math.floor(nextSettings.defaultReorderLevel)),
            ),
            updatedBy: user.uid,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'shops/main');
      }
    },
    [user],
  );

  return {
    products,
    suppliers,
    transactions,
    settings,
    loading,
    addProduct,
    updateProduct,
    deleteProduct,
    recordTransaction,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    updateSettings,
  };
}
