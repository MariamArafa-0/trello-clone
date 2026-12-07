import {useState} from 'react';
import{ useNavigate,Link} from "react-router-dom";
import {LoginUser} from "../services/authService";
import {useAuth} from "../context/AuthContext";
import googleIcon from "../assets/Google.png";
import githubIcon from "../assets/Github.png";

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
            navigate("/board");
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
                     <div className="social-divider">
                        <span>or login with</span>
                    </div>
                        <div className="social-icons-row">
                            <button
                                type="button"
                                className="social-icon-btn"
                                onClick={() => setError("Google login coming soon")}
                                title="Continue with Google"
                            >
                                <img src={googleIcon} alt="Google" />
                            </button>
        
                            <button
                                type="button"
                                className="social-icon-btn"
                                onClick={() => setError("GitHub login coming soon")}
                                title="Continue with GitHub"
                            >
                                <img src={githubIcon} alt="GitHub" />
                            </button>
                        </div>
                </form>
                     <p>
                    Don't have an account? <Link to="/register">Sign up</Link>
                </p>
            </div>
        </div>
    );


};

export default Login
