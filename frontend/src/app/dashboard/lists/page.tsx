"use client";

import { useState } from "react";
import { List, Plus, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useShoppingLists, ShoppingListCard } from "@/components/shopping-lists";
import { toast } from "sonner";

export default function ShoppingListsPage() {
    const { lists, createList } = useShoppingLists();
    const [creating, setCreating] = useState(false);
    const [newListName, setNewListName] = useState("");

    const handleCreate = async () => {
        if (newListName.trim()) {
            await createList(newListName.trim());
            setNewListName("");
            setCreating(false);
            toast.success("List created!");
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <List className="h-6 w-6" />
                        Shopping Lists
                    </h1>
                    <p className="text-slate-500 mt-1">
                        Organize your regular orders into reusable lists
                    </p>
                </div>
                <Button onClick={() => setCreating(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    New List
                </Button>
            </div>

            {/* Create new list */}
            {creating && (
                <Card className="mb-6">
                    <CardContent className="p-4">
                        <div className="flex gap-3">
                            <input
                                type="text"
                                value={newListName}
                                onChange={(e) => setNewListName(e.target.value)}
                                placeholder="Enter list name (e.g., Weekly Restock, Monthly Supplies)"
                                className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-primary-500"
                                autoFocus
                                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                            />
                            <Button onClick={handleCreate}>
                                <Check className="h-4 w-4 mr-1" />
                                Create
                            </Button>
                            <Button variant="ghost" onClick={() => setCreating(false)}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Lists */}
            {lists.length === 0 ? (
                <Card className="text-center py-16">
                    <CardContent>
                        <List className="h-16 w-16 mx-auto text-slate-300 mb-4" />
                        <h2 className="text-xl font-semibold text-slate-900 mb-2">
                            No shopping lists yet
                        </h2>
                        <p className="text-slate-500 mb-6 max-w-md mx-auto">
                            Create lists to organize products you regularly order together.
                            Perfect for weekly restocking or monthly supply orders.
                        </p>
                        <Button onClick={() => setCreating(true)}>
                            <Plus className="h-4 w-4 mr-2" />
                            Create Your First List
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-6">
                    {lists.map((list) => (
                        <ShoppingListCard key={list.id} list={list} />
                    ))}
                </div>
            )}

            {/* Tips */}
            {lists.length > 0 && (
                <Card className="mt-8 bg-slate-50 border-0">
                    <CardContent className="p-4">
                        <h3 className="font-semibold text-slate-900 mb-2">💡 Pro Tips</h3>
                        <ul className="text-sm text-slate-600 space-y-1">
                            <li>• Add products to lists using the list icon on product cards</li>
                            <li>• Use "Add All to Cart" to quickly reorder entire lists</li>
                            <li>• Duplicate lists to create variations for different needs</li>
                        </ul>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
