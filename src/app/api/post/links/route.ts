export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextResponse } from "next/server";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

/**
 * @swagger
 * /api/post/links:
 *   get:
 *     description: Returns Links
 *     responses:
 *       200:
 *         description: Returns Links
 *         content:
 *           /:
 *             example:
 *               status: 200
 *               success: true
 *               data: [
 *                       {
 *                          "nameko": "개인학습",
 *                          "url": "study",
 *                          "Subject": [
 *                                {
 *                                "nameko": "네트워크",
 *                                "url": "network"
 *                                }
 *                            ]
 *                        }
 *                   ]
 *               message: "Links found"
 *       405:
 *         description: Links not found
 */
export async function GET() {
  try {
    return NextResponse.json(createResponse("Links found", await getLinks()));
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: error || "Links not Found" },
      { status: 500 },
    );
  }
}

async function getLinks() {
  const Links = await prisma.category.findMany({
    orderBy: {
      ord: "asc",
    },
    select: {
      name: true,
      nameko: true,
      name_en: true,
      name_ja: true,
      name_zh: true,
      id: true,
      url: true,
      ord: true,
      desc: true,
      Subject: {
        orderBy: {
          category_no: "asc",
        },
        select: {
          name: true,
          nameko: true,
          name_en: true,
          name_ja: true,
          name_zh: true,
          url: true,
          id: true,
          category_no: true,
          desc: true,
          Series: {
            orderBy: {
              subject_no: "asc",
            },
            select: {
              name: true,
              nameko: true,
              name_en: true,
              name_ja: true,
              name_zh: true,
              url: true,
              id: true,
              subject_no: true,
              Post: {
                orderBy: {
                  series_no: "asc",
                },
                select: {
                  id: true,
                  url: true,
                  lock: true,
                  nameko: true,
                  series_no: true,
                  mod_date: true,
                },
              },
            },
          },
        },
      },
    },
  });

  return Links;
}
