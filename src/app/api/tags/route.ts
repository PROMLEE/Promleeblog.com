export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextResponse, NextRequest } from "next/server";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

/**
 * @swagger
 * /api/tags:
 *   get:
 *     description: Returns tag list
 *     parameters:
 *        - in: query
 *          name: sort
 *     responses:
 *       200:
 *         description: Returns tag list
 *         content:
 *           /:
 *             example:
 *               status: 200
 *               success: true
 *               data: [
 *                       {
 *                          id: 1,
 *                          name: "tag1",
 *                          nameko: "tag1",
 *                          is_primary: true
 *                        }
 *                      ]
 *               message: "Tag List found"
 *       405:
 *         description: Tags not found
 */
export async function GET(req: NextRequest) {
  const sort = req.nextUrl.searchParams.get("sort");
  try {
    return NextResponse.json(
      createResponse("Tag List found", await getTags(sort || "id")),
    );
  } catch (error) {
    return NextResponse.json({ error }, { status: 500 });
  }
}

async function getTags(sort?: string) {
  if (sort === "count") {
    const tags = await prisma.tag.findMany({
      where: {
        Post_Tag: {
          some: {
            Post: {
              lock: false,
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        nameko: true,
        name_en: true,
        name_ja: true,
        name_zh: true,
        is_primary: true,
        Post_Tag: {
          where: {
            Post: {
              lock: false,
            },
          },
          select: {
            Post: {
              select: {
                mod_date: true,
              },
            },
          },
        },
      },
      orderBy: {
        id: "asc",
      },
    });

    return tags
      .map(({ Post_Tag, ...tag }) => {
        let latestMs = -Infinity;
        for (const postTag of Post_Tag) {
          const ms = postTag.Post.mod_date.getTime();
          if (ms > latestMs) latestMs = ms;
        }
        return {
          ...tag,
          count: Post_Tag.length,
          latest_mod_date: Number.isFinite(latestMs)
            ? new Date(latestMs).toISOString()
            : null,
        };
      })
      .sort((a, b) => b.count - a.count);
  } else {
    return prisma.tag.findMany({
      orderBy: {
        id: "asc",
      },
      select: {
        id: true,
        name: true,
        nameko: true,
        name_en: true,
        name_ja: true,
        name_zh: true,
        is_primary: true,
      },
    });
  }
}
