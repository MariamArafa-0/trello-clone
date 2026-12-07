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
    const [showPassword, setShowPassword] = useState(false);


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

                    <div className="password-wrapper">
                    <input 
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Password "
                    value={formData.password}
                    onChange={handleChange}
                   
                    required
                    />
                        <button
                            type="button"
                            className="toggle-password-btn"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? (
                                
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                                    <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                            ) : (
                                
                                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                    <circle cx="12" cy="12" r="3" />
                                </svg>
                            )}
                        </button>
                    </div>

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
