import express from "express";
import Authmiddleware from "../middlewares/Authmiddleware.js";
import Ratelimit from "../middlewares/Ratelimit.js";
import {
    AvailableDeliveries, AcceptDelivery, DeclineDelivery, CancelDelivery,
    PickupDelivery, CompleteDelivery, ResendDeliveryOtp, MyActiveDeliveries, MyDeliveryHistory, GetMyDelivery,
} from "../controllers/Deliverycontroller.js";

const Deliveryroute = express.Router();

const limit = (max) => Ratelimit(60 * 1000, max, 5 * 60 * 1000);

// list (keep /my/* above /:id)

/**
 * @swagger
 * /api/auth/v6/deliveries/available:
 *   get:
 *     summary: Available Deliveries
 *     description: Latest 20 open (PENDING) deliveries this rider has not declined. Only a preview is shown (drop area, no customer name / phone / full address) until the rider accepts.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: Open deliveries
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 isOnline:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 2
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/DeliveryPreview'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a rider token, or account disabled
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.get("/deliveries/available", limit(30), Authmiddleware, AvailableDeliveries);

/**
 * @swagger
 * /api/auth/v6/deliveries/my/active:
 *   get:
 *     summary: My Active Deliveries
 *     description: Deliveries this rider has accepted or picked up and not yet delivered.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     responses:
 *       200:
 *         description: Active deliveries
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 count:
 *                   type: integer
 *                   example: 1
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Delivery'
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.get("/deliveries/my/active", limit(30), Authmiddleware, MyActiveDeliveries);

/**
 * @swagger
 * /api/auth/v6/deliveries/my/history:
 *   get:
 *     summary: My Delivery History
 *     description: Past delivered orders of this rider with pagination, plus delivered / cancelled / declined counts.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 50
 *         description: Items per page (maximum 50)
 *     responses:
 *       200:
 *         description: History fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 stats:
 *                   type: object
 *                   properties:
 *                     delivered:
 *                       type: integer
 *                       example: 25
 *                     cancelledByMe:
 *                       type: integer
 *                       example: 1
 *                     declinedByMe:
 *                       type: integer
 *                       example: 4
 *                 page:
 *                   type: integer
 *                   example: 1
 *                 totalPages:
 *                   type: integer
 *                   example: 3
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Delivery'
 *       401:
 *         description: Unauthorized
 *       429:
 *         description: Too many requests (rate limit - 20 per minute)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.get("/deliveries/my/history", limit(20), Authmiddleware, MyDeliveryHistory);

/**
 * @swagger
 * /api/auth/v6/deliveries/{id}:
 *   get:
 *     summary: Get My Delivery
 *     description: Get one delivery by ID. Only deliveries assigned to this rider are returned.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID
 *         example: 665f1c2e8a1b2c3d4e5f8888
 *     responses:
 *       200:
 *         description: Delivery fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Delivery'
 *       400:
 *         description: Invalid delivery id
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Delivery not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.get("/deliveries/:id", limit(30), Authmiddleware, GetMyDelivery);

// ride actions

/**
 * @swagger
 * /api/auth/v6/deliveries/{id}/accept:
 *   post:
 *     summary: Accept Delivery
 *     description: Accept an open delivery. The rider must be online and can hold only a limited number of active deliveries (default 2). Only one rider can win a delivery.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID
 *         example: 665f1c2e8a1b2c3d4e5f8888
 *     responses:
 *       200:
 *         description: Delivery accepted (full details returned)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Delivery accepted
 *                 data:
 *                   $ref: '#/components/schemas/Delivery'
 *       400:
 *         description: Invalid id, rider is offline, or active delivery limit reached
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: This delivery is no longer available
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.post("/deliveries/:id/accept", limit(15), Authmiddleware, AcceptDelivery);

/**
 * @swagger
 * /api/auth/v6/deliveries/{id}/decline:
 *   post:
 *     summary: Decline Delivery
 *     description: Hide an open delivery for this rider. Other riders still see it.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID
 *         example: 665f1c2e8a1b2c3d4e5f8888
 *     responses:
 *       200:
 *         description: Delivery declined
 *       400:
 *         description: Invalid delivery id
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Delivery not found or already taken
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.post("/deliveries/:id/decline", limit(20), Authmiddleware, DeclineDelivery);

/**
 * @swagger
 * /api/auth/v6/deliveries/{id}/cancel:
 *   post:
 *     summary: Cancel Accepted Delivery
 *     description: Cancel a delivery after accepting it and before pickup. It goes back to other riders. Not possible after the items are picked up.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID
 *         example: 665f1c2e8a1b2c3d4e5f8888
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reason
 *             properties:
 *               reason:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 300
 *                 example: Vehicle broke down
 *     responses:
 *       200:
 *         description: Delivery cancelled, open for other riders
 *       400:
 *         description: Invalid id, reason missing (3 to 300 characters), or items already picked up
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Active delivery not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.post("/deliveries/:id/cancel", limit(10), Authmiddleware, CancelDelivery);

/**
 * @swagger
 * /api/auth/v6/deliveries/{id}/pickup:
 *   patch:
 *     summary: Mark Items Picked Up
 *     description: Mark the items as picked up from the store. The order becomes OUT_FOR_DELIVERY and the delivery OTP email is sent to the customer.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID
 *         example: 665f1c2e8a1b2c3d4e5f8888
 *     responses:
 *       200:
 *         description: Items picked up
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Items picked up, go to the customer
 *                 otpEmailSent:
 *                   type: boolean
 *                   example: true
 *                 otpEmailMessage:
 *                   type: string
 *                   example: OTP email sent to customer (customer@gmail.com)
 *                 data:
 *                   $ref: '#/components/schemas/Delivery'
 *       400:
 *         description: Invalid delivery id
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Accepted delivery not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
Deliveryroute.patch("/deliveries/:id/pickup", limit(15), Authmiddleware, PickupDelivery);

/**
 * @swagger
 * /api/auth/v6/deliveries/{id}/resend-otp:
 *   post:
 *     summary: Resend Customer OTP Email
 *     description: Send the delivery OTP email to the customer again. Works only after the items are picked up.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID
 *         example: 665f1c2e8a1b2c3d4e5f8888
 *     responses:
 *       200:
 *         description: OTP email resent
 *       400:
 *         description: Invalid delivery id
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Active picked-up delivery not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Failed to resend the OTP email
 */
Deliveryroute.post("/deliveries/:id/resend-otp", limit(10), Authmiddleware, ResendDeliveryOtp);

/**
 * @swagger
 * /api/auth/v6/deliveries/{id}/deliver:
 *   post:
 *     summary: Complete Delivery with Customer OTP
 *     description: Hand over the order by entering the OTP the customer shows. After too many wrong OTPs the delivery is locked for a few minutes. For COD orders the response tells the amount to collect.
 *     tags:
 *       - Deliveries
 *     security:
 *       - RiderAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Delivery ID
 *         example: 665f1c2e8a1b2c3d4e5f8888
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - otp
 *             properties:
 *               otp:
 *                 type: string
 *                 description: Digits only (4 digits by default)
 *                 example: "4821"
 *     responses:
 *       200:
 *         description: Delivered
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Delivered success
 *                 collectCash:
 *                   type: number
 *                   description: Amount to collect for COD, 0 for online payment
 *                   example: 450
 *                 data:
 *                   $ref: '#/components/schemas/Delivery'
 *       400:
 *         description: Invalid id, OTP missing or wrong (attemptsLeft is returned), already delivered, or items not picked up yet
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Delivery not found
 *       409:
 *         description: Delivery status changed, refresh and try again
 *       429:
 *         description: Too many wrong OTPs (locked) or rate limit
 *       500:
 *         description: Internal server error
 */
Deliveryroute.post("/deliveries/:id/deliver", limit(20), Authmiddleware, CompleteDelivery);

export default Deliveryroute;