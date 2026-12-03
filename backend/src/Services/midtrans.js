import midtransClient from "midtrans-client";
import { env } from "../Config/env.js";

let snap = null;
let core = null;
let midtransAvailable = null;
let lastCheck = 0;

const getSnap = () => {
  if (!snap) {
    snap = new midtransClient.Snap({
      isProduction: env.midtransIsProduction, // Use Midtrans-specific env, not global isProduction
      serverKey: env.midtransServerKey,
      clientKey: env.midtransClientKey,
    });
  }
  return snap;
};

const getCore = () => {
  if (!core) {
    core = new midtransClient.CoreApi({
      isProduction: env.midtransIsProduction, // Use Midtrans-specific env, not global isProduction
      serverKey: env.midtransServerKey,
      clientKey: env.midtransClientKey,
    });
  }
  return core;
};

// Reset cache (call when env changes, e.g. after config reload)
export const resetMidtransCache = () => {
  midtransAvailable = null;
  lastCheck = 0;
};

// Mock response for development when Midtrans credentials are not configured or invalid
const createMockSnapResponse = (params) => {
  const mockOrderId = params.transaction_details.order_id;
  return {
    token: `mock-token-${mockOrderId}`,
    redirect_url: `${env.publicUrl}/checkout/finish?status=success&order_id=${mockOrderId}`,
  };
};

const mockNotification = (notificationJson) => {
  // For mock webhook, simulate settlement (payment success -> funds in escrow)
  return Promise.resolve({
    ...notificationJson,
    transaction_status: "settlement",
    fraud_status: "accept",
  });
};

const mockTransactionStatus = (orderId) => {
  return Promise.resolve({
    transaction_status: "settlement",
    transaction_id: `mock-${orderId}`,
    fraud_status: "accept",
  });
};

// Check if Midtrans is available (credentials configured and valid)
const checkMidtransAvailability = async () => {
  if (midtransAvailable !== null) return midtransAvailable;

  if (!env.midtransServerKey || !env.midtransClientKey) {
    midtransAvailable = false;
    return false;
  }

  try {
    const snapClient = getSnap();
    await snapClient.createTransaction({
      transaction_details: { order_id: `TEST-${Date.now()}`, gross_amount: 10000 },
      customer_details: { first_name: "Test", email: "test@test.com" },
    });
    midtransAvailable = true;
    return true;
  } catch (error) {
    midtransAvailable = false;
    return false;
  }
};

export const createSnapTransaction = async (params) => {
  const available = await checkMidtransAvailability();
  if (!available) {
    return createMockSnapResponse(params);
  }
  const snapClient = getSnap();
  return snapClient.createTransaction(params);
};

export const handleMidtransNotification = async (notificationJson) => {
  const available = await checkMidtransAvailability();
  if (!available) {
    return mockNotification(notificationJson);
  }
  const coreClient = getCore();
  return coreClient.transaction.notification(notificationJson);
};

export const getTransactionStatus = async (orderId) => {
  const available = await checkMidtransAvailability();
  if (!available) {
    return mockTransactionStatus(orderId);
  }
  const coreClient = getCore();
  return coreClient.transaction.status(orderId);
};

export const refundTransaction = async (orderId, amount, reason) => {
  const coreClient = getCore();
  return coreClient.transaction.refund(orderId, { amount, reason });
};

export const cancelTransaction = async (orderId) => {
  const coreClient = getCore();
  return coreClient.transaction.cancel(orderId);
};