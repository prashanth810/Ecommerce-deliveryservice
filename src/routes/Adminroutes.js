import express from "express";
import { AdminAuth } from "../middlewares/Authmiddleware.js";
import Ratelimit from "../middlewares/Ratelimit.js";
import {
    getPendingRiders,
    verifyRider,
    getAllRiders,
    getRiderById,
} from "../controllers/Adminridercontroller.js";

const Adminrouter = express.Router();
const limit = (max) => Ratelimit(60 * 1000, max, 5 * 60 * 1000);

// ─── Admin Rider Verification Endpoints ─────────────────────────────────────

/**
 * @swagger
 * /api/auth/v6/admin/riders/pending:
 *   get:
 *     summary: Get Pending Riders
 *     description: List riders waiting for admin verification. Use an admin token or the x-admin-key header.
 *     tags:
 *       - Admin Rider Verification
 *     security:
 *       - AdminBearer: []
 *       - AdminKey: []
 *     responses:
 *       200:
 *         description: Pending riders fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 total:
 *                   type: integer
 *                   example: 3
 *                 message:
 *                   type: string
 *                   example: Pending riders fetched successfully
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Rider'
 *       401:
 *         description: Admin token or x-admin-key missing / invalid
 *       403:
 *         description: Admin role required
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
// GET /api/auth/v6/admin/riders/pending - Get all riders pending admin verification
Adminrouter.get("/admin/riders/pending", limit(30), AdminAuth, getPendingRiders);

/**
 * @swagger
 * /api/auth/v6/admin/riders:
 *   get:
 *     summary: Get All Riders
 *     description: List all riders, optionally filtered by verification status.
 *     tags:
 *       - Admin Rider Verification
 *     security:
 *       - AdminBearer: []
 *       - AdminKey: []
 *     parameters:
 *       - in: query
 *         name: status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [pending, verified, rejected]
 *         description: Filter by verification status
 *     responses:
 *       200:
 *         description: Riders fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 total:
 *                   type: integer
 *                   example: 10
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Rider'
 *       401:
 *         description: Admin token or x-admin-key missing / invalid
 *       403:
 *         description: Admin role required
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
// GET /api/auth/v6/admin/riders - Get all riders (optional ?status=pending|verified|rejected)
Adminrouter.get("/admin/riders", limit(30), AdminAuth, getAllRiders);

/**
 * @swagger
 * /api/auth/v6/admin/riders/{id}:
 *   get:
 *     summary: Get Rider by ID
 *     description: Get one rider's full details.
 *     tags:
 *       - Admin Rider Verification
 *     security:
 *       - AdminBearer: []
 *       - AdminKey: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Rider ID
 *         example: 665f1c2e8a1b2c3d4e5f6a7b
 *     responses:
 *       200:
 *         description: Rider fetched
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Rider'
 *       401:
 *         description: Admin token or x-admin-key missing / invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Rider not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
// GET /api/auth/v6/admin/riders/:id - Get a single rider's full details
Adminrouter.get("/admin/riders/:id", limit(30), AdminAuth, getRiderById);

/**
 * @swagger
 * /api/auth/v6/admin/riders/{id}/verify:
 *   patch:
 *     summary: Approve or Reject Rider
 *     description: Approve (default) or reject a rider account. The rider gets an email either way. Approving makes the rider verified and active so they can log in.
 *     tags:
 *       - Admin Rider Verification
 *     security:
 *       - AdminBearer: []
 *       - AdminKey: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Rider ID
 *         example: 665f1c2e8a1b2c3d4e5f6a7b
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               verified:
 *                 type: boolean
 *                 description: Set true to approve and activate the rider; false rejects the application.
 *                 example: true
 *               action:
 *                 type: string
 *                 enum: [approve, reject]
 *                 description: Legacy alternative to verified.
 *                 example: reject
 *               reason:
 *                 type: string
 *                 description: Rejection reason (used when action is reject)
 *                 example: Driving licence image is not clear
 *     responses:
 *       200:
 *         description: Rider approved or rejected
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
 *                   example: Rider account verified successfully! Confirmation email sent to rider.
 *                 emailSent:
 *                   type: boolean
 *                   description: Only returned on approve
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Rider'
 *       401:
 *         description: Admin token or x-admin-key missing / invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Rider account not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 *   post:
 *     summary: Approve or Reject Rider (POST)
 *     description: Same as the PATCH version.
 *     tags:
 *       - Admin Rider Verification
 *     security:
 *       - AdminBearer: []
 *       - AdminKey: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Rider ID
 *         example: 665f1c2e8a1b2c3d4e5f6a7b
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               verified:
 *                 type: boolean
 *                 description: Set true to approve and activate the rider; false rejects the application.
 *                 example: true
 *               action:
 *                 type: string
 *                 enum: [approve, reject]
 *                 description: Legacy alternative to verified.
 *                 example: reject
 *               reason:
 *                 type: string
 *                 example: Driving licence image is not clear
 *     responses:
 *       200:
 *         description: Rider approved or rejected
 *       401:
 *         description: Admin token or x-admin-key missing / invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Rider account not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
// PATCH & POST /api/auth/v6/admin/riders/:id/verify - Approve or reject rider account
// Body: { action: "approve" | "reject", reason?: string }
// Automatically sends email to rider on verification!
Adminrouter.patch("/admin/riders/:id/verify", limit(20), AdminAuth, verifyRider);
Adminrouter.post("/admin/riders/:id/verify", limit(20), AdminAuth, verifyRider);

/**
 * @swagger
 * /api/auth/v6/admin/verify-rider/{id}:
 *   patch:
 *     summary: Approve or Reject Rider (shortcut path)
 *     description: Shortcut for /admin/riders/{id}/verify. Same body and responses. (POST also works on this path.)
 *     tags:
 *       - Admin Rider Verification
 *     security:
 *       - AdminBearer: []
 *       - AdminKey: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Rider ID
 *         example: 665f1c2e8a1b2c3d4e5f6a7b
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               verified:
 *                 type: boolean
 *                 description: Set true to approve and activate the rider; false rejects the application.
 *                 example: true
 *               action:
 *                 type: string
 *                 enum: [approve, reject]
 *                 description: Legacy alternative to verified.
 *                 example: reject
 *               reason:
 *                 type: string
 *                 example: Documents are not clear
 *     responses:
 *       200:
 *         description: Rider approved or rejected
 *       401:
 *         description: Admin token or x-admin-key missing / invalid
 *       403:
 *         description: Admin role required
 *       404:
 *         description: Rider account not found
 *       429:
 *         description: Too many requests (rate limit)
 *       500:
 *         description: Internal server error
 */
// Direct shortcut path for convenience:
// PATCH /api/auth/v6/admin/verify-rider/:id
Adminrouter.patch("/admin/verify-rider/:id", limit(20), AdminAuth, verifyRider);
Adminrouter.post("/admin/verify-rider/:id", limit(20), AdminAuth, verifyRider);

export default Adminrouter;