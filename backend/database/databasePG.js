require("dotenv").config();
const {Pool} = require('pg');   // Import the Pool class from the pg

const pool =  new Pool({
    host:"localhost",
    user:"postgres",
    port:process.env.DB_PORT,
    password:process.env.DB_PASSWORD,
    database:process.env.DB_NAME
});

pool.query(`SELECT * FROM Products`,(err,res)=>{
    if(err){
        console.log(err);
    }
    else{
        console.log(res.rows); //log rows returned by the query
    }
})

module.exports = pool;