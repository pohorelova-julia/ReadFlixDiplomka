import { useState } from "react"
import { apiFetch } from "../services/api"

function AddBookModal({close,refresh}){

 const [form,setForm] = useState({
  title:"",
  author:"",
  pages:""
 })

 async function submit(){

  await apiFetch("/library",{
   method:"POST",
   body:JSON.stringify(form)
  })

  refresh()

  close()

 }

 return(

  <div className="modal">

   <input
    placeholder="title"
    onChange={e=>setForm({...form,title:e.target.value})}
   />

   <input
    placeholder="author"
    onChange={e=>setForm({...form,author:e.target.value})}
   />

   <input
    placeholder="pages"
    onChange={e=>setForm({...form,pages:e.target.value})}
   />

   <button onClick={submit}>
    add
   </button>

  </div>

 )

}

export default AddBookModal