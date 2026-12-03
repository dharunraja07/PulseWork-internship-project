import { Router } from "express"
import { analyzeContent } from "../ai/gemini-text.js";
import Task from "../models/Task.js"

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
router.post("/analyse/:taskId" , async(req,res)=>{
    const userId = req.user.userId;
    const taskId = req.params.taskId;
    const task = await Task.findById({_id:taskId , userId:userId});
    // console.log(task);
    if(task == null ){
        res.status(400).json({"message":"Task Not Found" })
     }
     const description = task.description;
     const prompt = `Analyze the following task Description and provide insights : ${description}`;
     const result = await analyzeContent(prompt);

     res.json({message: "Analysis Completed ",
        "description":description,
        result,
      });
      
    // console.log(`user ${userId} requested analysis for task #{taskId} `);
})

export default router;