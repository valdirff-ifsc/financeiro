import test from "node:test";
import assert from "node:assert/strict";
import { compareMonths, normalizeQuantity, sanitizeReceipt, summarizeMonth } from "../src/groceries.js";

const item = (product, quantity, unit, totalPrice, purchaseDate) => ({ product, name: product, category: "Outros", quantity, unit, totalPrice, purchaseDate });

test("soma o mesmo produto ignorando acento e caixa, e converte g para kg", () => {
  const rows = summarizeMonth([
    item("Macarrão", 500, "g", 5, "2026-10-03"),
    item("macarrao", 1, "kg", 9, "2026-10-20"),
    item("Macarrão", 1, "kg", 9, "2026-11-02"),
  ], "2026-10");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].quantity, 1.5);
  assert.equal(rows[0].total, 14);
});

test("compara com o mês anterior", () => {
  const items = [item("Pão", 10, "un", 20, "2026-10-01"), item("Pão", 15, "un", 30, "2026-11-01"), item("Leite", 2, "l", 12, "2026-11-01")];
  const rows = compareMonths(items, "2026-11", "2026-10");
  const bread = rows.find((row) => row.product === "Pão");
  assert.equal(bread.delta, 5);
  assert.equal(bread.deltaPct, 0.5);
  assert.equal(rows.find((row) => row.product === "Leite").previousQuantity, null);
});

test("sanitiza resposta da IA", () => {
  const result = sanitizeReceipt({ store: " Mercado X ", date: "03/10/2026", items: [{ name: "PAO FR", product: "Pão francês", category: "Padaria", quantity: 300, unit: "g", total_price: "4.5" }, { name: "", product: "" }] });
  assert.equal(result.date, "");
  assert.equal(result.items.length, 1);
  assert.deepEqual([result.items[0].quantity, result.items[0].unit, result.items[0].totalPrice], [0.3, "kg", 4.5]);
  assert.deepEqual(normalizeQuantity(2, "xx"), { quantity: 2, unit: "un" });
});

import { categoryDetails } from "../src/calculations.js";

test("detalha gastos e receitas por categoria", () => {
  const data = {
    categories: [{ id: "c1", name: "Mercado", color: "#d97706" }, { id: "c2", name: "Salário", color: "#1f9d55" }],
    accounts: [], cards: [], planningItems: [],
    transactions: [
      { id: "1", type: "expense", description: "Feira", amount: 50, date: "2026-10-05", categoryId: "c1" },
      { id: "2", type: "expense", description: "Padaria", amount: 30, date: "2026-10-09", categoryId: "c1" },
      { id: "3", type: "income", description: "Salário", amount: 5000, date: "2026-10-05", categoryId: "c2" },
      { id: "4", type: "transfer", description: "Entre contas", amount: 100, date: "2026-10-06", categoryId: "" },
      { id: "5", type: "expense", description: "Outro mês", amount: 99, date: "2026-09-06", categoryId: "c1" },
    ],
  };
  const result = categoryDetails(data, "2026-10");
  assert.equal(result.expense.length, 1);
  assert.equal(result.expense[0].total, 80);
  assert.equal(result.expense[0].rows[0].description, "Padaria");
  assert.equal(result.income[0].total, 5000);
});
