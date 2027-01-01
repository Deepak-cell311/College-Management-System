const mongoose=require("mongoose");
const requestSchema=new mongoose.Schema({
    id:{type:String,required:true},
    category:{type:String,required:true,enum:["Academics","Attendance","Fees","Campus services","Other"]},
    subject:{type:String,required:true,maxlength:100},
    detail:{type:String,required:true,maxlength:1000},
    status:{type:String,required:true,enum:["Open","Resolved"]},
    revision:{type:Number,required:true,min:1},
    createdAt:{type:Date,required:true},
    resolution:{type:String,maxlength:1000,default:""},
    resolvedAt:{type:Date,default:null},
    resolvedBy:{type:mongoose.Schema.Types.ObjectId,default:null}
},{_id:false});
const schema=new mongoose.Schema({
    _id:{type:mongoose.Schema.Types.ObjectId,ref:"student",required:true},
    requests:{type:[requestSchema],default:[]}
},{collection:"student_support_desks"});
module.exports=mongoose.model("student_support_desk",schema);
