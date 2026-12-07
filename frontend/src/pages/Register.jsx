import {useState} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import {registerUser} from '../services/authService';
import googleIcon from "../assets/Google.png";
import githubIcon from "../assets/Github.png";

const Register=()=>{
    const navigate = useNavigate();
    const [formData,setFormData]=useState({
        fullName:"",
        username:"",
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
        })
    };
      
    const handleSubmit=async(e)=>{
        e.preventDefault();
        setError("");
        setLoading(true);

        try{
            if (formData.password.length < 6 || !/[A-Za-z]/.test(formData.password) || !/\d/.test(formData.password)) {
                setError("Password must be at least 6 characters and include at least one letter and one number.");
                return;
            }

            await registerUser(formData);
            navigate("/login");
        } catch (err) {
           setError(err.response?.data?.message ||"Registration failed");
        } 
        finally{
            setLoading(false);
        }
    };

    return(
         <div className="auth-page">
            <div className="auth-card">
                <h1>Create your account</h1>
                <p>Start organizing your work with your team.</p>

                <form onSubmit={handleSubmit}>
                    <input 
                    type="text"
                    name="fullName"
                    placeholder="Full Name"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    />

                    <input 
                    type="text"
                    name="username"
                    placeholder="Username"
                    value={formData.username}
                    onChange={handleChange}/>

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
                    minLength={6}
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

                    {error && <p className="error">{error}</p>}

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>
                    <div className="social-divider">
                    <span>or sign up with</span>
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
                <p >Already have an account? <Link to="/login">Log in</Link></p>
            </div>
        </div>
    );
};

export default Register
