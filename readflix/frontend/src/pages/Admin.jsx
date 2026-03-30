import { useState } from "react"
import { apiFetch } from "../services/api"

function Admin(){

 const [file,setFile] = useState(null)

 async function upload(){

  const form = new FormData()

  form.append("bookFile",file)

  await apiFetch("/uploads",{
   method:"POST",
   body:form
  })

  alert("uploaded")

 }

 return(

  <div className="page">

   <h1>Admin</h1>

   <input
    type="file"
    onChange={e=>setFile(e.target.files[0])}
   />

   <button
    className="btn btn-primary"
    onClick={upload}
   >
    Upload
   </button>

  </div>

 )

}

export default Admin