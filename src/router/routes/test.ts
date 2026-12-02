import { Router } from "express";
import type { Request, Response } from "express";
import express from "express";
import {createTeacher} from '@/services/TeacherService.js'
import {sendLoginEmail} from  '@/services/EmailService.js'
import { ExoscaleClient } from '@exoscale/sdk'

const router = Router();

router.get("/test-1", express.json(), (req: Request, res: Response) => {
    return res.status(200).json({response:"Hello World!"});
})

export default router;