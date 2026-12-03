const express = require("express");
const waitlistService = require("../services/waitlistService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");
const { wrap } = require("./_wrap");

const router = express.Router();
const staffOnly = [demoAuth, requireRole("staff")];

// API-01
router.get(
  "/patients",
  ...staffOnly,
  wrap(async (req, res) => {
    res.json({ data: await waitlistService.listPatients() });
  }),
);

// API-02
router.post(
  "/waitlist",
  ...staffOnly,
  wrap(async (req, res) => {
    res.status(201).json({ data: await waitlistService.createEntry(req.body || {}, req.user) });
  }),
);

// API-03
router.get(
  "/waitlist",
  ...staffOnly,
  wrap(async (req, res) => {
    res.json({
      data: await waitlistService.listEntries({
        specializationId: req.query.specializationId,
        status: req.query.status,
      }),
    });
  }),
);

// API-04
router.patch(
  "/waitlist/:id/priority",
  ...staffOnly,
  wrap(async (req, res) => {
    res.json({ data: await waitlistService.changePriority(req.params.id, req.body || {}, req.user) });
  }),
);

module.exports = router;
