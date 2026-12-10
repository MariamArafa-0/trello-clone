import { useNavigate } from "react-router-dom";
import {useState, useEffect} from "react";
import {useAuth} from "../context/AuthContext";
import { getMyProfile, updateMyProfile } from "../services/userService";
import ProfileTrello from "../assets/ProfileTrello.png";

const Profile =()=>{
    const navigate = useNavigate();
    const {user,token,login,logout}=useAuth();

    const [formData,setFormData]=useState({
        fullName: "",
        username: "",
        avatarUrl: "",
        bio: ""
    });

    const [error,setError]=useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showPhotoModal, setShowPhotoModal] = useState(false);

    useEffect (()=>{
        const fetchMyProfile  =async ()=>{
            try{
                const data = await getMyProfile(token);
                const profile=data.user|| data;

                setFormData({
                    fullName: profile.fullName||"",
                    username: profile.username || "",
                    avatarUrl: profile.avatarUrl || "",
                    bio: profile.bio || ""
                });

                login(profile,token);
            }catch(err){
                setError(
                    err.response?.data?.message || "Failed to load profile"
                );
            }finally{
                setLoading(false);
            }
        };

        if(token){
            fetchMyProfile();
        }
    }, [token]);

    const handleChange=(e)=>{
        setFormData({
            ...formData,
            [e.target.name]:e.target.value
        });
    };

    const handleImageUpload=(e)=>{
        const file=e.target.files[0];
        if(!file){
            return;
        }
        if(file.size>1*1024*1024){
            setError("Image size must be less than 1 MB");
            return;
        }

        setError("");
        const reader= new FileReader();
        reader.onloadend=()=>{
            setFormData((prev)=>({
                ...prev,
                avatarUrl:reader.result
            }));
        };

        reader.readAsDataURL(file);
        setShowPhotoModal(false);
    };

    const handleRemovePhoto = () => {
        setFormData((prev) => ({ ...prev, avatarUrl: "" }));
        setShowPhotoModal(false);
    };

    const handleSubmit=async (e)=>{
        e.preventDefault();

        setError("");
        setSuccess("");
        setSaving(true);

        try{
            const data=await updateMyProfile(token,formData);
            const updatedUser=data.user||data;

            login(updatedUser, token);
            
             setSuccess("Profile updated successfully!");
        }catch(err){
            setError(
                err.response?.data?.message||"Failed to update profile"
            );
        }finally {
            setSaving(false);
        }
    };

    if(loading){
        return <p>Loading profile...</p>;
    }

    return(
         <div className="profile-page">
            <button type="button" className="back-to-board-btn" onClick={()=>navigate("/board")}> </button>
            <div className="profile-card">
                <div className="avatar-upload-section">
                    <label
                        htmlFor="avatar-upload"
                        className="top-avatar-trigger"
                        title="Click to upload photo"
                    >
                        <img
                            src={formData.avatarUrl || ProfileTrello}
                            alt="Profile Avatar"
                            className="profile-avatar"
                        />
                        
                    </label>

                    

                    <input
                        id="avatar-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        style={{ display: "none" }}
                    />

                    {formData.avatarUrl && (
                    <button
                    type="button"
                    className="remove-avatar-badge"
                    onClick={handleRemovePhoto}
                    data-tooltip="Remove photo"
                    aria-label="Remove photo"
                >
                    
                    <svg viewBox="0 0 24 24" width="38" height="38" fill="#5e6c84">
                
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6" />
                    <path d="M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                </svg>
                </button>
                )}       
                    
                </div>
                <h1>My Profile</h1>
                <p>Manage your personal information.</p>


                <form onSubmit={handleSubmit}>
                    <label>Full Name</label>
                    <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    />

                    <label>Username</label>
                    <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    />

                    <label>Email</label>
                    <input
                    type="email"
                    value={user?.email||""}
                    disabled
                    />


                    <label>Bio</label>
                    <textarea
                     name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    placeholder="Tell us about yourself"
                    />

                    {error && <p className="error-message">{error}</p>}
                    {success && <p className="success-message">{success}</p>}

                    <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button>
                    <button type="button" className="logout-button"onClick={() => { logout();navigate("/login");}}>Log out</button>
   
                </form>
                </div>
     
        </div>        
    );
};
export default Profile;
