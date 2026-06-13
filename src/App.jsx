import Navbar from "./components/navbar/navbar";
import Authentication from "./pages/Authentication/Authentication";
import Dachborad from "./pages/Dachborad/Dashboard";
import Home from "./pages/Home/home";
import NewsDetails from "./pages/Newsdetails/Newsdetails";
import MahaliyaPage from "./pages/Mahaliyapag";
import Aalamiyapage from "./pages/Aalamiyapage";
import Techpage from "./pages/Techpage";
import Normalsihaypage from "./pages/normalsihaypage";
import EktisadPage from "./pages/ejtisadpage";
import Riyadapag from "./pages/Riyadapag";
import ContactUs from "./pages/Contactus/Contactus";
import Politics from "./pages/politics/politics";
import NotificationPermission from "./components/Notificationpermission ";
import Footer from "./components/footer/footer";
import About from "./pages/About/About";
import Privacy from "./pages/privacy/privacy";
import ScrollManagerm from "./components/ScrollManager";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
function App() {


  return (
    <>
      <ScrollManagerm />
      <Navbar />
      
        <Routes>
          <Route path="/authentication" element={<Authentication />} />
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dachborad />} />
         <Route path="/news/:slug" element={<NewsDetails />} />
          <Route path="/local" element={<MahaliyaPage />} />
          <Route path="/world" element={<Aalamiyapage />} />
          <Route path="/technology" element={<Techpage />} />
          <Route path="/health" element={<Normalsihaypage />} />
          <Route path="/economy" element={<EktisadPage />} />
          <Route path="/sports" element={<Riyadapag />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/politics" element={<Politics />} />
          <Route path="/about" element={<About />} /> 
          <Route path="/privacy" element={<Privacy />} />
        </Routes>
        <Footer />
   <NotificationPermission />
    </>
  )
}

export default App
