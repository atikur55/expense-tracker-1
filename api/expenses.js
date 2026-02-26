const { randomUUID } = require("node:crypto");

const KV_KEY = "expenses:data";

function send(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  if (!req.body) {
    return {};
  }

  if (typeof req.body === "object") {
    return req.body;
  }

  try {
    return JSON.parse(req.body);
  } catch {
    return null;
  }
}

function getKvConfig() {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    return null;
  }

  return {
    url: url.replace(/\/$/, ""),
    token,
  };
}

async function kvCommand(kv, parts) {
  const commandPath = parts.map((part) => encodeURIComponent(String(part))).join("/");
  const response = await fetch(`${kv.url}/${commandPath}`, {
    headers: {
      Authorization: `Bearer ${kv.token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`KV request failed with ${response.status}`);
  }

  const result = await response.json();
  if (result.error) {
    throw new Error(result.error);
  }

  return result.result;
}

async function readExpenses(kv) {
  const raw = await kvCommand(kv, ["get", KV_KEY]);
  if (!raw) {
    return [];
  }

  try {
    const data = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function writeExpenses(kv, expenses) {
  await kvCommand(kv, ["set", KV_KEY, JSON.stringify(expenses)]);
}

module.exports = async (req, res) => {
  const kv = getKvConfig();
  if (!kv) {
    return send(res, 500, {
      success: false,
      message: "KV is not configured. Connect Vercel KV in project settings.",
    });
  }

  if (req.method === "GET") {
    try {
      const expenses = await readExpenses(kv);
      return send(res, 200, { success: true, expenses });
    } catch (error) {
      return send(res, 500, { success: false, message: error.message });
    }
  }

  if (req.method !== "POST") {
    return send(res, 405, { success: false, message: "Only GET and POST are allowed." });
  }

  const payload = parseBody(req);
  if (!payload) {
    return send(res, 400, { success: false, message: "Invalid JSON payload." });
  }

  const action = payload.action;

  try {
    const expenses = await readExpenses(kv);

    if (action === "add") {
      const date = String(payload.date || "").trim();
      const title = String(payload.title || "").trim();
      const amount = Number(payload.amount || 0);

      if (!date || !title || !amount || amount <= 0) {
        return send(res, 422, {
          success: false,
          message: "Date, title, and valid amount are required.",
        });
      }

      const updated = [...expenses, { id: randomUUID(), date, title, amount }];
      await writeExpenses(kv, updated);
      return send(res, 201, { success: true, expenses: updated });
    }

    if (action === "delete") {
      const id = String(payload.id || "").trim();
      if (!id) {
        return send(res, 422, { success: false, message: "Expense id is required." });
      }

      const updated = expenses.filter((item) => String(item.id) !== id);
      if (updated.length === expenses.length) {
        return send(res, 404, { success: false, message: "Expense not found." });
      }

      await writeExpenses(kv, updated);
      return send(res, 200, { success: true, expenses: updated });
    }

    return send(res, 400, { success: false, message: "Invalid action." });
  } catch (error) {
    return send(res, 500, { success: false, message: error.message || "Server error." });
  }
};