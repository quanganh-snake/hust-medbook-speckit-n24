const express = require("express");
const offerService = require("../services/offerService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { wrap } = require("./_wrap");

const router = express.Router();

// API-07
router.get(
  "/offers",
  demoAuth,
  requireRole("staff"),
  wrap(async (req, res) => {
    res.json({ data: await offerService.listForStaff({ status: req.query.status }) });
  }),
);

// API-11
router.get(
  "/my-offers",
  demoAuth,
  requireRole("patient"),
  wrap(async (req, res) => {
    res.json({ data: await offerService.listMine(req.user, { status: req.query.status }) });
  }),
);

// API-12
router.post(
  "/offers/:id/accept",
  demoAuth,
  requireRole("patient"),
  wrap(async (req, res) => {
    res.json({ data: await offerService.accept(req.params.id, req.body || {}, req.user) });
  }),
);

// API-13
router.post(
  "/offers/:id/decline",
  demoAuth,
  requireRole("patient"),
  wrap(async (req, res) => {
    res.json({ data: await offerService.decline(req.params.id, req.user) });
  }),
);

module.exports = router;
