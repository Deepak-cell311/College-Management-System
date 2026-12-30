// Separate, immutable simulation records. The built-in unique _id index is the deduplication gate.
const mongoose = require("mongoose");
const schema = new mongoose.Schema({
    _id: {type:String, required:true},
    studentId: {type:mongoose.Schema.Types.ObjectId, required:true, immutable:true},
    classId: {type:mongoose.Schema.Types.ObjectId, required:true, immutable:true},
    semester: {type:Number, required:true, min:1, max:6, immutable:true},
    amountMinor: {type:Number, required:true, min:0, max:100000000, immutable:true},
    currency: {type:String, enum:["INR"], required:true, immutable:true},
    quote: {type:String, required:true, immutable:true},
    recordedAt: {type:Date, required:true, immutable:true}
},{versionKey:false});
module.exports=mongoose.model("demoFeeReceipt",schema);
