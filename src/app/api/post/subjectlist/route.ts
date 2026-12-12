export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextResponse, NextRequest } from "next/server";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

/**
 * @swagger
 * /api/post/subjectlist:
 *   get:
 *     description: Returns Subject List
 *     parameters:
 *        - in: query
 *          name: categoryurl
 *     responses:
 *       200:
 *         description: Returns Subject List
 *         content:
 *           /:
 *             example:
 *               status: 200
 *               success: true
 *               data: [
 *                       {
 *                          "id": "1",
 *                          "category_id": "1",
 *                          "name": "Network",
 *                          "nameko": "네트워크",
 *                          "url": "network",
 *                          "subject_no": 1,
 *                      }
 *                   ]
 *               message: "Subject List found"
 *       404:
 *         description: Subject List not found
 */
export async function GET(req: NextRequest) {
  const categoryurl = req.nextUrl.searchParams.get("categoryurl");
  if (!categoryurl)
    return NextResponse.json({ error: "Category name Error" }, { status: 404 });
  try {
    const subjectList = await getSubjectList(categoryurl);
    if (!subjectList)
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 },
      );
    return NextResponse.json(
      createResponse("Subject List found", subjectList),
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Subject List error" },
      { status: 500 },
    );
  }
}

async function getSubjectList(categoryurl: string) {
  const category = await prisma.category.findFirst({
    where: {
      url: categoryurl,
    },
    select: {
      id: true,
      name: true,
      nameko: true,
      desc: true,
    },
  });

  if (!category) return null;

  const subjectList = {
    name: category.name,
    nameko: category.nameko,
    desc: category.desc,
    Subject: await prisma.subject.findMany({
      where: {
        category_id: category.id,
      },
      orderBy: {
        category_no: "asc",
      },
    }),
  };

  if (!subjectList) {
    throw new Error("Subject List error");
  }

  return subjectList;
}
