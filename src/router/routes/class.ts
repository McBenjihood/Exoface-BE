    import express, { Router } from "express";
import type { Request, Response } from "express";
import {authenticateJwt, requireRole} from "@/middleware/authMiddleware.js"
import {getClasses, findOrCreateClass, getStudentsOfClass, deleteClassWithItsStudents} from "@/services/ClassesService.js";
import {addModule} from "@/services/ModuleService.js";

const router = Router();

router.use(authenticateJwt);
router.get("/showclasses",requireRole("teacher","admin"), async (req: Request, res: Response) => {
    try{

        const classes = await getClasses();
        const simplifiedClasses = classes.map(c => ({
            name: c.name
        }));

        return res.status(200).json({
            message: "erfolgreich",
            data: simplifiedClasses
        });
    } catch (e: any) {
        console.error(e);
    }
})

router.get("/:name/students", requireRole("teacher","admin"), async (req: Request, res: Response) => {
    try {
        const {name} = req.params;
        if (typeof name !== "string") {
            return res.status(400).json({ error: "Klassenname fehlt." });
        }
        const students = await getStudentsOfClass(name);

        return res.status(200).json({
            message: "erfolgreich",
            data: students
        });
    } catch (e: any) {
        console.error(e);
        return res.status(500).json({ error: "Lernende konnten nicht geladen werden." });
    }
});
router.use(authenticateJwt);
router.delete("/deleteclasses", requireRole("admin","teacher"), async (req: Request, res: Response)=> {
    try {
        const className = req.body;
        console.log("className", className.classname);
        if (!className) {
            return res.status(400).json({ error: "Body Leer" });
        }
        await deleteClassWithItsStudents(className.classname);
        return res.status(200).json({ message: `Klasse ${className.classname} gelöscht.` });

        } catch (e: any) {
            console.error(e);
        return res.status(500).json({ error: e.message });
        }


});



export default router;