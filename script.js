const SALARY = 70000;
const CURRENCY_SYMBOL = "৳";
const API_URL = "/api/expenses";

let expenses = [];

const expenseForm = document.getElementById("expenseForm");
const expenseTable = document.getElementById("expenseTable");
const salaryEl = document.getElementById("salary");
const totalExpenseEl = document.getElementById("totalExpense");
const balanceEl = document.getElementById("balance");
const savingsEl = document.getElementById("savings");
const dateEl = document.getElementById("date");
const titleEl = document.getElementById("title");
const amountEl = document.getElementById("amount");

function formatMoney(value) {
  return `${CURRENCY_SYMBOL} ${Number(value).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

async function requestApi(method, payload = null) {
  const options = { method, headers: { "Content-Type": "application/json" } };
  if (payload) {
    options.body = JSON.stringify(payload);
  }

  const response = await fetch(API_URL, options);
  let result = {};

  try {
    result = await response.json();
  } catch (_) {
    // Ignore parse error and throw generic error below.
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Request failed.");
  }

  return result;
}

function calculate() {
  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  const remaining = SALARY - total;

  salaryEl.textContent = formatMoney(SALARY);
  totalExpenseEl.textContent = formatMoney(total);
  balanceEl.textContent = formatMoney(remaining);
  savingsEl.textContent = formatMoney(remaining);
}

function createCell(text) {
  const cell = document.createElement("td");
  cell.textContent = text;
  return cell;
}

function renderTable() {
  expenseTable.innerHTML = "";

  if (!expenses.length) {
    const row = document.createElement("tr");
    row.className = "empty-row";

    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "No expenses added yet.";

    row.appendChild(cell);
    expenseTable.appendChild(row);
    calculate();
    return;
  }

  expenses.forEach((item) => {
    const row = document.createElement("tr");

    row.appendChild(createCell(item.date));
    row.appendChild(createCell(item.title));
    row.appendChild(createCell(formatMoney(item.amount)));

    const actionCell = document.createElement("td");
    const button = document.createElement("button");
    button.className = "delete-btn";
    button.type = "button";
    button.textContent = "Delete";
    button.addEventListener("click", () => deleteExpense(item.id));

    actionCell.appendChild(button);
    row.appendChild(actionCell);
    expenseTable.appendChild(row);
  });

  calculate();
}

async function loadExpenses() {
  try {
    const result = await requestApi("GET");
    expenses = Array.isArray(result.expenses) ? result.expenses : [];
  } catch (error) {
    alert(`Failed to load expenses: ${error.message}`);
    expenses = [];
  }

  renderTable();
}

expenseForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const amountValue = Number(amountEl.value);
  if (!dateEl.value || !titleEl.value.trim() || !amountValue || amountValue <= 0) {
    return;
  }

  try {
    const result = await requestApi("POST", {
      action: "add",
      date: dateEl.value,
      title: titleEl.value.trim(),
      amount: amountValue,
    });

    expenses = result.expenses;
    renderTable();
    expenseForm.reset();
    dateEl.valueAsDate = new Date();
  } catch (error) {
    alert(`Failed to add expense: ${error.message}`);
  }
});

async function deleteExpense(id) {
  try {
    const result = await requestApi("POST", { action: "delete", id });
    expenses = result.expenses;
    renderTable();
  } catch (error) {
    alert(`Failed to delete expense: ${error.message}`);
  }
}

dateEl.valueAsDate = new Date();
loadExpenses();
