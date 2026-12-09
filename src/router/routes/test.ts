import { Router } from "express";
import type { Request, Response } from "express";
import express from "express";

const router = Router();

router.get("/test-1", express.json(), (req: Request, res: Response) => {
    return res.status(200).json({response:"Hello World!"});
})

export default router;