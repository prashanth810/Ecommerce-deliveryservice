import express from "express";
import { CustomerAuth } from "../middlewares/Authmiddleware.js";
import Ratelimit from "../middlewares/Ratelimit.js";
import { GetMyDeliveryOtp } from "../controllers/Otpcontroller.js";

const Otproute = express.Router();

/**
 * @swagger
 * /api/auth/v6/customer/delivery-otp:
 *   get:
 *     summary: Get My Delivery OTP
 *     description: The logged-in customer sees the OTP to tell the rider at the door. The same OTP stays valid for a number of days and then changes automatically.
 *     tags:
 *       - Customer Delivery OTP
 *     security:
 *       - CustomerAuth: []
 *     responses:
 *       200:
 *         description: OTP fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     otp:
 *                       type: string
 *                       example: "4821"
 *                     expiresAt:
 *                       type: string
 *                       format: date-time
 *                     daysLeft:
 *                       type: integer
 *                       example: 7
 *       400:
 *         description: Invalid customer
 *       401:
 *         description: Unauthorized - token missing, invalid or expired
 *       403:
 *         description: Only customers can use this API
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
// customer token required
Otproute.get("/customer/delivery-otp", Ratelimit(60 * 1000, 20, 5 * 60 * 1000), CustomerAuth, GetMyDeliveryOtp);

export default Otproute;