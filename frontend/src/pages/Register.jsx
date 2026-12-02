import {useState} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import {registerUser} from '../services/authService';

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

                    <input 
                    type="password"
                    name="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    />

                    {error && <p className="error">{error}</p>}

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>
                </form> 
                <p >Already have an account? <Link to="/login">Log in</Link></p>
            </div>
        </div>
    );
};

export default Register
