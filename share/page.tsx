"use client"

export default function SharePage(){

  return(

    <div style={{padding:"40px"}}>

      <h1>分享靈修</h1>

      <textarea
        placeholder="寫下你的靈修心得"
        style={{width:"300px",height:"100px"}}
      />

      <br/>

      <button>
        發布
      </button>

    </div>

  )
}