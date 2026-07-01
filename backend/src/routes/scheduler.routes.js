const express = require("express");
const { schedule } = require("../controllers/scheduler.controller");

const router = express.Router();

router.post("/schedule", schedule);

module.exports = router;