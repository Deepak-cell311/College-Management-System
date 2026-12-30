const router = require("express").Router();
// The old implementation accepted caller-supplied amounts and offered no
// persistent account/order reconciliation. Keep real charging disabled.
const unavailable=(_req,res)=>res.status(503).json({message:"Online payments are disabled pending verified billing integration"});
router.post("/create-order",unavailable);
router.post("/verify-payment",unavailable);
module.exports=router;
