import axios from "axios"; //JS library to make HTTP req

const api = axios.create({
  baseURL: "http://localhost:5000/api",
});

export default api;