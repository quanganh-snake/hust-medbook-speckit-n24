const express = require("express");
const notificationService = require("../services/notificationService");
const { demoAuth } = require("../middleware/demoAuth");
const { wrap } = require("./_wrap");

const router = express.Router();

// API-14: mọi vai trò đã đăng nhập.
router.get(
  "/notifications",
  demoAuth,
  wrap(async (req, res) => {
    res.json({ data: await notificationService.listMine(req.user) });
  }),
);

module.exports = router;
