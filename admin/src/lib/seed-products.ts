
import {
  collection,
  doc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "./firebase";

const catalog = [
  {
    category: "Purifiers",
    base: 8999,
    names: [
      "AquaPure RO 7 Stage",
      "AquaPure Copper RO",
      "CrystalFlow UV Purifier",
      "CrystalFlow RO UV",
      "PureLife Alkaline RO",
      "HydroMax Smart RO",
      "AquaShield Commercial RO",
      "PureDrop Wall Mount RO",
      "AquaFresh Mineral RO",
      "ClearWave Premium RO",
    ],
  },
  {
    category: "Dispensers",
    base: 4999,
    names: [
      "HydroCool Hot Cold Dispenser",
      "AquaServe Tabletop Dispenser",
      "PureChill Floor Dispenser",
      "CrystalTap Water Dispenser",
      "AquaServe Bottom Load",
      "HydroCool Stainless Dispenser",
      "PureLife Mini Dispenser",
      "AquaFresh Hot Water Dispenser",
      "ClearWave Office Dispenser",
      "HydroMax Premium Dispenser",
    ],
  },
  {
    category: "Pumps",
    base: 899,
    names: [
      "AquaBoost 75 GPD Pump",
      "AquaBoost 100 GPD Pump",
      "HydroForce Booster Pump",
      "PureFlow RO Pump",
      "CrystalFlow Pressure Pump",
      "AquaMax 24V Pump",
      "HydroForce Compact Pump",
      "PureLife High Pressure Pump",
      "AquaBoost Commercial Pump",
      "ClearWave RO Motor",
    ],
  },
  {
    category: "Filters",
    base: 299,
    names: [
      "Sediment Filter 10 Inch",
      "Activated Carbon Filter",
      "RO Membrane 75 GPD",
      "RO Membrane 100 GPD",
      "UF Filter Cartridge",
      "Post Carbon Filter",
      "Alkaline Mineral Cartridge",
      "Pre Carbon Filter",
      "Inline Sediment Cartridge",
      "Antiscalant Filter",
    ],
  },
  {
    category: "Spare Parts",
    base: 149,
    names: [
      "RO Faucet Chrome",
      "Water Flow Restrictor",
      "Solenoid Valve 24V",
      "Float Valve Assembly",
      "RO Housing 10 Inch",
      "Water Pipe 1/4 Inch",
      "SMPS Power Adapter 24V",
      "TDS Controller",
      "RO Pressure Switch",
      "Quick Connect Elbow Set",
    ],
  },
];

export async function seedProducts() {
  const batch = writeBatch(db);
  let count = 0;

  catalog.forEach((group, groupIndex) => {
    group.names.forEach((name, index) => {
      const sku = `CAL-${groupIndex + 1}-${String(
        index + 1
      ).padStart(3, "0")}`;

      const retailPrice = group.base + index * 250;

      const productRef = doc(db, "products", sku);

      batch.set(productRef, {
        name,
        sku,
        category: group.category,
        description: `${name} - quality water purification product from Califnco.`,
        retailPrice,
        wholesalePrice: Math.round(retailPrice * 0.8),
        stock: 20 + index * 2,
        imageUrl: "",
        isActive: true,
        createdAt: serverTimestamp(),
      });

      count++;
    });
  });

  await batch.commit();

  return count;
}
