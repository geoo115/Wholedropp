"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import clsx from "clsx";

interface Category {
  id: number;
  name: string;
}

interface CategoryFilterProps {
  categories: Category[];
  selectedCategory?: number;
}

export function CategoryFilter({ categories, selectedCategory }: CategoryFilterProps) {
  const searchParams = useSearchParams();

  return (
    <nav className="space-y-1">
      <Link
        href="/products"
        className={clsx(
          "block px-3 py-2 rounded-lg text-sm transition-colors",
          !selectedCategory
            ? "bg-primary-50 text-primary-700 font-medium"
            : "text-gray-600 hover:bg-gray-50"
        )}
      >
        All Products
      </Link>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/products?category=${category.id}`}
          className={clsx(
            "block px-3 py-2 rounded-lg text-sm transition-colors",
            selectedCategory === category.id
              ? "bg-primary-50 text-primary-700 font-medium"
              : "text-gray-600 hover:bg-gray-50"
          )}
        >
          {category.name}
        </Link>
      ))}
    </nav>
  );
}
