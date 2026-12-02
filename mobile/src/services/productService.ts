
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";

import { db } from "../lib/firebase";
import { Product } from "../types/product";

export function subscribeToProducts(
  callback: (products: Product[]) => void,
  onError?: (error: Error) => void
) {
  const productsQuery = query(
    collection(db, "products"),
    where("isActive", "==", true)
  );

  return onSnapshot(
    productsQuery,
    (snapshot) => {
      const products = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      })) as Product[];

      callback(products);
    },
    (error) => {
      onError?.(error);
    }
  );
}
