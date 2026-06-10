const express = require("express");  //import Express Library
const cors = require("cors");        //Cross-Origin Resource Sharing
const morgan = require("morgan");    //logs HTTP req 

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

//Testing route
app.get("/",(req,res) => {
    res.send("App running");
});

module.exports=app;