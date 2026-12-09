import { Router } from "express";
import type { Request, Response } from "express";
import express from "express";


const router = Router();

router.get("/test-get", express.json(),async (req: Request, res: Response)=> {
    return res.status(200).json({templates: "Hello World!"});
});

export default router;