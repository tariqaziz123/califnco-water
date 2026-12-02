
"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { seedProducts } from "@/lib/seed-products";

export default function SeedPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSeed() {
    try {
      setLoading(true);
      setMessage("Signing in...");

      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const count = await seedProducts();

      setMessage(`${count} products successfully added!`);
    } catch (error) {
      console.error(error);
      setMessage("Error: Check credentials and Firestore rules.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow">
        <h1 className="text-2xl font-bold mb-2">
          Califnco Product Seeder
        </h1>

        <p className="text-gray-500 mb-6">
          Import the initial product catalog.
        </p>

        <input
          className="w-full border p-3 rounded-lg mb-3"
          placeholder="Admin email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full border p-3 rounded-lg mb-4"
          placeholder="Admin password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <button
          onClick={handleSeed}
          disabled={loading}
          className="w-full bg-blue-600 text-white p-3 rounded-lg disabled:opacity-50"
        >
          {loading ? "Importing..." : "Import 50 Products"}
        </button>

        <p className="mt-4 text-sm">{message}</p>
      </div>
    </main>
  );
}
