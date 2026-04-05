require('dotenv').config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const multer = require("multer");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();
app.use(cors());
app.use(express.json());
app.use(helmet());
app.use(rateLimit({ windowMs: 15*60*1000, max:100 }));

mongoose.connect(process.env.MONGO_URI);

// upload
const storage = multer.diskStorage({
 destination:(req,file,cb)=>cb(null,"uploads/"),
 filename:(req,file,cb)=>cb(null,Date.now()+"-"+file.originalname)
});
const upload = multer({storage});
app.use("/uploads", express.static("uploads"));

// models
const Product = mongoose.model("Product", {
 name:String, image:String, usd:Number, btc:String
});

// auth
app.post("/login",(req,res)=>{
 if(req.body.username===process.env.ADMIN_USER && req.body.password===process.env.ADMIN_PASS){
  const token=jwt.sign({user:"admin"},process.env.SECRET);
  res.json({token});
 } else res.sendStatus(401);
});

function auth(req,res,next){
 const t=req.headers.authorization;
 if(!t) return res.sendStatus(403);
 try{ jwt.verify(t,process.env.SECRET); next(); }
 catch{ res.sendStatus(403); }
}

// routes
app.get("/products", async(req,res)=> res.json(await Product.find()));

app.post("/products", auth, upload.single("image"), async(req,res)=>{
 await Product.create({
  name:req.body.name,
  image:req.file?"/uploads/"+req.file.filename:req.body.image,
  usd:req.body.usd,
  btc:req.body.btc
 });
 res.json({ok:true});
});

app.listen(3000,()=>console.log("SERVER RUNNING"));
