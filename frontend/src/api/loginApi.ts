import api from "./axios";


const login = async (phone: string, password: string) => {
    const response = await api.post("/login", { phone, password });
    return response.data;
}

export default login;

