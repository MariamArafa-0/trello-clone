import {useState} from 'react';
import{ useNavigate,Link} from "react-router-dom";
import {LoginUser} from "../services/authService";
import {useAuth} from "../context/AuthContext";

const Login=()=>{
    const navigate=useNavigate();
    const {login}=useAuth();

    const [formData,setFormData]=useState({
        email:"",
        password:""
    });

    const [error,setError]=useState("");
    const[loading,setLoading]=useState(false);

    const handleChange=(e)=>{
      
        setFormData({
            ...formData,
            [e.target.name]:e.target.value
        });

    };

    const handleSubmit=async(e)=>{
        e.preventDefault();
        setError("");
        setLoading(true);

        try{
            const data=await LoginUser(formData);
            login(data.user,data.token);
            navigate("/profile"); //should be changed to board in interation phase
        }catch(error){
            setError(error.response?.data?.message||"Invalid email or password");
        }finally{
            setLoading(false);
        }
    };

    return(<div className="auth-page">
            <div className="auth-card">
                <h1>Welcome back</h1>
                <p>Log in to continue to your workspace.</p>

                <form onSubmit={handleSubmit}>
                    <input 
                    type="email"
                    name="email"
                    placeholder="Email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    />

                    <input 
                    type="password"
                    name="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={handleChange}
                    required/>

                    {error &&<p className="error-message">{error}</p>}
                    <button type="submit" disabled={loading}> {loading ? "Logging in..." : "Log in"}</button>
                </form>
                     <p>
                    Don't have an account? <Link to="/register">Sign up</Link>
                </p>
            </div>
        </div>
    );


};

export default Login