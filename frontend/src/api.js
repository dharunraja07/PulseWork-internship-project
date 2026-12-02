import axios from "axios";
const api = axios.create({baseURL: "http://localhost:3000"})

//runs before every request : attach the token with isf we have one
api.interceptors.request.use((config) => {
const token = localStorage.getItem("Token")
if(token) config.headers.Authorization = `Bearer ${token}`
return config
})
export default api;

//runs on every response : a 401 means the token is missing or expired
// api.interceptors.response.use(
//     (res) => res,
//     (err) => {
//         if
//     }
// )