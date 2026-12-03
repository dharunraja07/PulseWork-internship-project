import { Router } from "express"
import { analyzeContent } from "../ai/gemini-text.js";

const router= Router()

router.post("/analyse",async(req,res)=>{
    const content=req.body.content;
    console.log("The message body is :",req.body)
    if(!content || content.trim()===""){
        return res.status(400).json({message:"Content is required"})
    }
    const result=await analyzeContent(content);
    res.json({message: "Analyze content", result});


    

})

export default router;