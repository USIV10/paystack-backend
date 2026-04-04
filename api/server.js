// api/index.js
import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// ✅ Initialize Payment
app.post("/initialize", async (req, res) => {
  try {
    const { email, amount } = req.body;

    const response = await axios.post(
      "https://api.paystack.co/transaction/initialize",
      {
        email,
        amount,
        callback_url: "https://mobipos-api-m.vercel.app/payment/success",

        // ✅ ADD THIS
        metadata: {
          cancel_action: "https://mobipos-api-m.vercel.app/payment/cancel",
        },
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    // ✅ Send full response including reference
    res.json({
      authorization_url: response.data.data.authorization_url,
      access_code: response.data.data.access_code,
      reference: response.data.data.reference,
    });

  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Payment initialization failed" });
  }
});

// ✅ Verify Payment
app.get("/verify/:reference", async (req, res) => {
  try {
    const { reference } = req.params;

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const data = response.data.data;

    // ✅ Clean response
    res.json({
      status: data.status,
      amount: data.amount,
      reference: data.reference,
      paid_at: data.paid_at,
      channel: data.channel,
    });

  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({ error: "Verification failed" });
  }
});

// ✅ Paystack callback landing pages (WebView detects these URLs)
app.get("/payment/success", (req, res) => {
  res.send(`
    <html>
      <body style="text-align:center;font-family:sans-serif;">
        <h2>✅ Payment Successful</h2>
        <p>You can close this window.</p>
      </body>
    </html>
  `);
});

app.get("/payment/cancel", (req, res) => {
  res.send(`
    <html>
      <body style="text-align:center;font-family:sans-serif;">
        <h2>❌ Payment Cancelled</h2>
        <p>You can close this window.</p>
      </body>
    </html>
  `);
});

// ✅ Required for Vercel — export app instead of app.listen()
export default app;
