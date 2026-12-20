export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextResponse } from "next/server";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

/**
 * @swagger
 * /api/post/nav:
 *   get:
 *     description: Returns navigation category and subject links
 *     responses:
 *       200:
 *         description: Returns navigation links
 *       500:
 *         description: Navigation links not found
 */
export async function GET() {
  try {
    return NextResponse.json(createResponse("Nav links found", await getNav()));
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { error: error || "Nav links not Found" },
      { status: 500 },
    );
  }
}

async function getNav() {
  return prisma.category.findMany({
    orderBy: {
      ord: "asc",
    },
    select: {
      id: true,
      url: true,
      ord: true,
      name: true,
      nameko: true,
      name_en: true,
      name_ja: true,
      name_zh: true,
      Subject: {
        orderBy: {
          category_no: "asc",
        },
        select: {
          id: true,
          url: true,
          category_no: true,
          name: true,
          nameko: true,
          name_en: true,
          name_ja: true,
          name_zh: true,
        },
      },
    },
  });
}
