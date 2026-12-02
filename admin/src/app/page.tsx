
"use client";

import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  User,
} from "firebase/auth";
import {
  collection,
  getDoc,
  doc,
  getDocs,
  updateDoc,
  addDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const [productName, setProductName] = useState("");
  const [productSku, setProductSku] = useState("");
  const [productCategory, setProductCategory] = useState("Purifiers");
  const [productDescription, setProductDescription] = useState("");
  const [retailPrice, setRetailPrice] = useState("");
  const [wholesalePrice, setWholesalePrice] = useState("");
  const [productStock, setProductStock] = useState("");
  const [savingProduct, setSavingProduct] = useState(false);
  const [productsCount, setProductsCount] = useState(0);
  const [customersCount, setCustomersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAdmin(false);

      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));

        if (userDoc.data()?.role !== "admin") {
          setError("Access denied. Admin account required.");
          await signOut(auth);
          setLoading(false);
          return;
        }

        setIsAdmin(true);

        const [ordersSnap, productsSnap, usersSnap, servicesSnap] =
          await Promise.all([
            getDocs(collection(db, "orders")),
            getDocs(collection(db, "products")),
            getDocs(collection(db, "users")),
            getDocs(collection(db, "services")),
          ]);

        const orderData = ordersSnap.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        orderData.sort((a: any, b: any) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;
          return dateB - dateA;
        });

        setOrders(orderData);
        const serviceData = servicesSnap.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        serviceData.sort((a: any, b: any) => {
          const dateA = a.createdAt?.toMillis?.() || 0;
          const dateB = b.createdAt?.toMillis?.() || 0;
          return dateB - dateA;
        });

        setServices(serviceData);
        setProductsCount(productsSnap.size);
        setProducts(
          productsSnap.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          }))
        );
        setCustomersCount(
          usersSnap.docs.filter(
            (item) => item.data().role === "customer"
          ).length
        );
        setError("");
      } catch (err: any) {
        setError(err.message || "Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    try {
      setLoading(true);
      setError("");
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err: any) {
      setError(err.message || "Login failed.");
      setLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      await updateDoc(doc(db, "orders", orderId), {
        orderStatus: status,
      });

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order.id === orderId
            ? { ...order, orderStatus: status }
            : order
        )
      );

      alert("Order status updated successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to update order status.");
    }
  };

  const updateServiceStatus = async (
    serviceId: string,
    status: string
  ) => {
    try {
      await updateDoc(doc(db, "services", serviceId), {
        status,
      });

      setServices((previousServices) =>
        previousServices.map((service) =>
          service.id === serviceId
            ? { ...service, status }
            : service
        )
      );

      alert("Service status updated successfully!");
    } catch (error) {
      console.error(error);
      alert("Failed to update service status.");
    }
  };

  const resetProductForm = () => {
    setProductName("");
    setProductSku("");
    setProductCategory("Purifiers");
    setProductDescription("");
    setRetailPrice("");
    setWholesalePrice("");
    setProductStock("");
    setEditingProductId(null);
    setShowProductForm(false);
  };

  const saveProduct = async () => {
    if (
      !productName.trim() ||
      !productSku.trim() ||
      !retailPrice ||
      !wholesalePrice ||
      !productStock
    ) {
      alert("Please fill all required fields.");
      return;
    }

    const retail = Number(retailPrice);
    const wholesale = Number(wholesalePrice);
    const stock = Number(productStock);

    if (
      !Number.isFinite(retail) ||
      !Number.isFinite(wholesale) ||
      !Number.isInteger(stock) ||
      retail <= 0 ||
      wholesale < 0 ||
      stock < 0
    ) {
      alert("Enter valid prices and a non-negative whole-number stock.");
      return;
    }

    setSavingProduct(true);

    try {
      const productData = {
        name: productName.trim(),
        sku: productSku.trim(),
        category: productCategory,
        description: productDescription.trim(),
        retailPrice: retail,
        wholesalePrice: wholesale,
        stock,
        isActive: true,
        imageUrl: "",
      };

      if (editingProductId) {
        await updateDoc(doc(db, "products", editingProductId), productData);
      } else {
        await addDoc(collection(db, "products"), {
          ...productData,
          createdAt: serverTimestamp(),
        });
      }

      const snapshot = await getDocs(collection(db, "products"));

      setProducts(
        snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }))
      );

      setProductsCount(snapshot.size);
      resetProductForm();
      alert("Product saved successfully!");
    } catch (error: any) {
      console.error(error);
      alert(error.message || "Unable to save product.");
    } finally {
      setSavingProduct(false);
    }
  };

  const editProduct = (product: any) => {
    setEditingProductId(product.id);
    setProductName(product.name || "");
    setProductSku(product.sku || "");
    setProductCategory(product.category || "Purifiers");
    setProductDescription(product.description || "");
    setRetailPrice(String(product.retailPrice ?? ""));
    setWholesalePrice(String(product.wholesalePrice ?? ""));
    setProductStock(String(product.stock ?? 0));
    setShowProductForm(true);
  };

  const toggleProductStatus = async (product: any) => {
    try {
      await updateDoc(doc(db, "products", product.id), {
        isActive: product.isActive === false,
      });

      setProducts((previous) =>
        previous.map((item) =>
          item.id === product.id
            ? { ...item, isActive: product.isActive === false }
            : item
        )
      );
    } catch (error) {
      console.error(error);
      alert("Unable to update product status.");
    }
  };

  const removeProduct = async (productId: string) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "products", productId));
      setProducts((previous) =>
        previous.filter((item) => item.id !== productId)
      );
      setProductsCount((previous) => previous - 1);
    } catch (error) {
      console.error(error);
      alert("Unable to delete product.");
    }
  };

  if (loading) {
    return <div className="p-10 text-center">Loading dashboard...</div>;
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 p-5">
        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow">
          <h1 className="mb-2 text-2xl font-bold text-slate-800">
            CALIFNCO ADMIN
          </h1>
          <p className="mb-6 text-slate-500">Sign in to your dashboard</p>

          <input
            className="mb-4 w-full rounded-lg border p-3"
            type="email"
            placeholder="Admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <input
            className="mb-4 w-full rounded-lg border p-3"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

          <button
            onClick={handleLogin}
            className="w-full rounded-lg bg-cyan-700 p-3 font-semibold text-white"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              CALIFNCO
            </h1>
            <p className="text-slate-500">Admin Dashboard</p>
          </div>

          <button
            onClick={() => signOut(auth)}
            className="rounded-lg bg-red-600 px-5 py-2 text-white"
          >
            Sign Out
          </button>
        </header>

        <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-slate-500">Total Orders</p>
            <h2 className="mt-2 text-3xl font-bold">{orders.length}</h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-slate-500">Total Products</p>
            <h2 className="mt-2 text-3xl font-bold">{productsCount}</h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-slate-500">Total Customers</p>
            <h2 className="mt-2 text-3xl font-bold">{customersCount}</h2>
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold text-slate-800">
            Recent Orders
          </h2>

          {orders.length === 0 ? (
            <p className="text-slate-500">No orders found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b">
                      <td className="p-3">{order.id.slice(0, 8)}</td>
                      <td className="p-3">{order.customerName}</td>
                      <td className="p-3">₹{order.totalAmount}</td>
                      <td className="p-3">{order.paymentStatus}</td>
                      <td className="p-3">
                        <select
                          value={order.orderStatus || "placed"}
                          onChange={(e) =>
                            updateOrderStatus(order.id, e.target.value)
                          }
                          className="rounded-lg border border-slate-300 p-2"
                        >
                          <option value="placed">Placed</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-800">
              Product Management
            </h2>

            <button
              onClick={() => {
                resetProductForm();
                setShowProductForm(true);
              }}
              className="rounded-lg bg-cyan-700 px-4 py-2 text-white"
            >
              + Add Product
            </button>
          </div>

          {showProductForm && (
            <div className="mb-6 grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-4 md:grid-cols-2">
              <input
                className="rounded-lg border p-3"
                placeholder="Product name"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
              />

              <input
                className="rounded-lg border p-3"
                placeholder="SKU"
                value={productSku}
                onChange={(e) => setProductSku(e.target.value)}
              />

              <select
                className="rounded-lg border p-3"
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
              >
                <option>Purifiers</option>
                <option>Dispensers</option>
                <option>Pumps</option>
                <option>Filters</option>
                <option>Spare Parts</option>
              </select>

              <input
                className="rounded-lg border p-3"
                type="number"
                min="0.01"
                placeholder="Retail price"
                value={retailPrice}
                onChange={(e) => setRetailPrice(e.target.value)}
              />

              <input
                className="rounded-lg border p-3"
                type="number"
                min="0"
                placeholder="Wholesale price"
                value={wholesalePrice}
                onChange={(e) => setWholesalePrice(e.target.value)}
              />

              <input
                className="rounded-lg border p-3"
                type="number"
                min="0"
                step="1"
                placeholder="Stock quantity"
                value={productStock}
                onChange={(e) => setProductStock(e.target.value)}
              />

              <textarea
                className="rounded-lg border p-3 md:col-span-2"
                placeholder="Product description"
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
              />

              <div className="flex gap-3 md:col-span-2">
                <button
                  onClick={saveProduct}
                  disabled={savingProduct}
                  className="rounded-lg bg-cyan-700 px-5 py-2 text-white disabled:opacity-50"
                >
                  {savingProduct ? "Saving..." : editingProductId ? "Update Product" : "Save Product"}
                </button>

                <button
                  onClick={resetProductForm}
                  className="rounded-lg border px-5 py-2"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Retail Price</th>
                  <th className="p-3">Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-b">
                    <td className="p-3 font-medium">{product.name}</td>
                    <td className="p-3">{product.category}</td>
                    <td className="p-3">₹{product.retailPrice}</td>
                    <td className="p-3">{product.stock}</td>
                    <td className="p-3">
                      {product.isActive === false ? "Inactive" : "Active"}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => editProduct(product)}
                          className="rounded bg-blue-600 px-3 py-1 text-white"
                        >
                          Edit
                        </button>

                        <button
                          onClick={() => toggleProductStatus(product)}
                          className="rounded bg-amber-600 px-3 py-1 text-white"
                        >
                          {product.isActive === false ? "Activate" : "Deactivate"}
                        </button>

                        <button
                          onClick={() => removeProduct(product.id)}
                          className="rounded bg-red-600 px-3 py-1 text-white"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold text-slate-800">
            Service Requests
          </h2>

          {services.length === 0 ? (
            <p className="text-slate-500">No service requests found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-slate-50">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Service Type</th>
                    <th className="p-3">City</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {services.map((service) => (
                    <tr key={service.id} className="border-b">
                      <td className="p-3">{service.customerName}</td>
                      <td className="p-3">{service.phone}</td>
                      <td className="p-3">{service.serviceType}</td>
                      <td className="p-3">{service.city}</td>
                      <td className="p-3">
                        <select
                          value={service.status || "requested"}
                          onChange={(e) =>
                            updateServiceStatus(service.id, e.target.value)
                          }
                          className="rounded-lg border border-slate-300 p-2"
                        >
                          <option value="requested">Requested</option>
                          <option value="assigned">Assigned</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
