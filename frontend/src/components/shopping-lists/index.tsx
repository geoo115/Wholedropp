"use client";

import { useState, useEffect, createContext, useContext, ReactNode } from "react";
import {
    List,
    Plus,
    Trash2,
    ShoppingCart,
    Edit2,
    Check,
    X,
    Package,
    Copy,
    MoreVertical
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/context/cart-context";
import { api, Product } from "@/lib/api";
import { formatGBP } from "@/lib/utils";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";

// Types
interface ShoppingListItem {
    id: number;
    productId: number;
    quantity: number;
    product?: Product;
}

interface ShoppingList {
    id: number;
    name: string;
    items: ShoppingListItem[];
    createdAt: string;
    updatedAt: string;
}

interface ShoppingListContextType {
    lists: ShoppingList[];
    createList: (name: string) => Promise<ShoppingList | null>;
    deleteList: (id: number) => void;
    renameList: (id: number, name: string) => void;
    addToList: (listId: number, productId: number, quantity?: number) => void;
    removeFromList: (listId: number, productId: number) => void;
    updateQuantity: (listId: number, productId: number, quantity: number) => void;
    duplicateList: (id: number) => Promise<ShoppingList | null>;
}

// Context
const ShoppingListContext = createContext<ShoppingListContextType | undefined>(undefined);

export function ShoppingListProvider({ children }: { children: ReactNode }) {
    const [lists, setLists] = useState<ShoppingList[]>([]);

    // Fetch lists from backend
    useEffect(() => {
        loadLists();
    }, []);

    const loadLists = async () => {
        try {
            const res = await api.shoppingLists.getAll();
            if (res.success && res.data) {
                // Map backend response to frontend interface
                // Ensure items are mapped correctly
                const mappedLists: ShoppingList[] = res.data.map((l: any) => ({
                    id: l.id,
                    name: l.name,
                    items: l.items?.map((i: any) => ({
                        id: i.id,
                        productId: i.product_id,
                        quantity: i.quantity,
                        product: i.product
                    })) || [],
                    createdAt: l.created_at || new Date().toISOString(),
                    updatedAt: l.updated_at || new Date().toISOString()
                }));
                setLists(mappedLists);
            }
        } catch (e) {
            console.error("Failed to load shopping lists", e);
            toast.error("Failed to load shopping lists");
        }
    };

    const createList = async (name: string): Promise<ShoppingList | null> => {
        try {
            const res = await api.shoppingLists.create(name);
            if (res.success && res.data) {
                const data = res.data as any;
                const newList: ShoppingList = {
                    id: data.id,
                    name: data.name,
                    items: [],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                };
                setLists(prev => [...prev, newList]);
                return newList;
            }
        } catch (e) {
            console.error("Failed to create list", e);
            toast.error("Failed to create list");
        }
        return null;
    };

    const deleteList = async (id: number) => {
        const previousLists = [...lists];
        setLists(prev => prev.filter(l => l.id !== id));

        try {
            const res = await api.shoppingLists.delete(id);
            if (!res.success) {
                throw new Error(res.error || "Failed");
            }
        } catch (e) {
            console.error("Failed to delete list", e);
            toast.error("Failed to delete list");
            setLists(previousLists);
        }
    };

    const renameList = async (id: number, name: string) => {
        // Optimistic update - actually we will just warn for now as API support is limited/unknown
        console.warn("Renaming not fully supported via API yet");
    };

    const addToList = async (listId: number, productId: number, quantity = 1) => {
        try {
            const res = await api.shoppingLists.addItem(listId, productId, quantity);
            if (res.success) {
                loadLists();
                toast.success("Item added to list");
            }
        } catch (e) {
            console.error("Failed to add to list", e);
            toast.error("Failed to add Item");
        }
    };

    const removeFromList = async (listId: number, productId: number) => {
        const list = lists.find(l => l.id === listId);
        if (!list) return;

        const item = list.items.find(i => i.productId === productId);
        if (!item) return;

        // Optimistic
        setLists(prev => prev.map(l =>
            l.id === listId
                ? { ...l, items: l.items.filter(i => i.productId !== productId) }
                : l
        ));

        try {
            await api.shoppingLists.removeItem(listId, item.id);
        } catch (e) {
            console.error("Failed to remove item", e);
            loadLists(); // Revert
        }
    };

    const updateQuantity = async (listId: number, productId: number, quantity: number) => {
        if (quantity <= 0) {
            removeFromList(listId, productId);
            return;
        }

        // Optimistic
        setLists(prev => prev.map(l =>
            l.id === listId
                ? {
                    ...l,
                    items: l.items.map(i =>
                        i.productId === productId ? { ...i, quantity } : i
                    )
                }
                : l
        ));

        try {
            // Re-use addItem or appropriate update method
            await api.shoppingLists.addItem(listId, productId, quantity);
        } catch (e) {
            console.error("Failed to update quantity", e);
        }
    };

    const duplicateList = async (id: number): Promise<ShoppingList | null> => {
        const original = lists.find(l => l.id === id);
        if (!original) return null;

        try {
            const res = await api.shoppingLists.create(`${original.name} (Copy)`);
            if (res.success && res.data) {
                const newListData = res.data as any;
                const newListId = newListData.id;

                // Add all items
                for (const item of original.items) {
                    await api.shoppingLists.addItem(newListId, item.productId, item.quantity);
                }
                loadLists();

                // Return tentative object
                const newList: ShoppingList = {
                    id: newListId,
                    name: newListData.name,
                    items: original.items,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };
                return newList;
            }
        } catch (e) {
            console.error("Duplicate list failed", e);
            toast.error("Failed to duplicate list");
        }
        return null;
    };

    return (
        <ShoppingListContext.Provider value={{
            lists,
            createList,
            deleteList,
            renameList,
            addToList,
            removeFromList,
            updateQuantity,
            duplicateList,
        }}>
            {children}
        </ShoppingListContext.Provider>
    );
}

export function useShoppingLists() {
    const context = useContext(ShoppingListContext);
    if (!context) {
        throw new Error("useShoppingLists must be used within ShoppingListProvider");
    }
    return context;
}

// Shopping Lists Dashboard Widget
export function ShoppingListsWidget({ className }: { className?: string }) {
    const { lists, createList, deleteList } = useShoppingLists();
    const [newListName, setNewListName] = useState("");
    const [creating, setCreating] = useState(false);

    const handleCreate = async () => {
        if (newListName.trim()) {
            await createList(newListName.trim());
            setNewListName("");
            setCreating(false);
            toast.success("List created!");
        }
    };

    return (
        <Card className={className}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                    <List className="h-5 w-5 text-primary-600" />
                    Shopping Lists
                    <Badge className="ml-2">{lists.length}</Badge>
                </CardTitle>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCreating(true)}
                >
                    <Plus className="h-4 w-4" />
                </Button>
            </CardHeader>
            <CardContent>
                {creating && (
                    <div className="flex gap-2 mb-4">
                        <input
                            type="text"
                            value={newListName}
                            onChange={(e) => setNewListName(e.target.value)}
                            placeholder="List name..."
                            className="flex-1 px-3 py-2 border rounded-lg text-sm"
                            autoFocus
                            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                        />
                        <Button size="sm" onClick={handleCreate}>
                            <Check className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setCreating(false)}>
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                )}

                {lists.length === 0 && !creating ? (
                    <div className="text-center py-8">
                        <List className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500 mb-3">No shopping lists yet</p>
                        <Button variant="outline" size="sm" onClick={() => setCreating(true)}>
                            <Plus className="h-4 w-4 mr-1" />
                            Create First List
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {lists.slice(0, 5).map((list) => (
                            <Link
                                key={list.id}
                                href={`/dashboard/lists/${list.id}`}
                                className="flex items-center justify-between p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors group"
                            >
                                <div>
                                    <p className="font-medium text-slate-900 text-sm">{list.name}</p>
                                    <p className="text-xs text-slate-500">
                                        {list.items.length} item{list.items.length !== 1 ? "s" : ""}
                                    </p>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        deleteList(list.id);
                                        toast.success("List deleted");
                                    }}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </Link>
                        ))}

                        {lists.length > 5 && (
                            <Link href="/dashboard/lists">
                                <Button variant="ghost" className="w-full text-sm">
                                    View all {lists.length} lists
                                </Button>
                            </Link>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

// Add to List Button (for product cards)
interface AddToListButtonProps {
    productId: number;
    className?: string;
}

export function AddToListButton({ productId, className }: AddToListButtonProps) {
    const { lists, addToList, createList } = useShoppingLists();
    const [open, setOpen] = useState(false);
    const [newListName, setNewListName] = useState("");

    const handleAddToList = (listId: number) => {
        addToList(listId, productId);
        setOpen(false);
        toast.success("Added to list!");
    };

    const handleCreateAndAdd = async () => {
        if (newListName.trim()) {
            const list = await createList(newListName.trim());
            if (list) {
                addToList(list.id, productId);
                setNewListName("");
                setOpen(false);
                toast.success(`Added to "${list.name}"`);
            }
        }
    };

    return (
        <div className={cn("relative", className)}>
            <Button
                variant="ghost"
                size="sm"
                onClick={() => setOpen(!open)}
                className="h-8 w-8 p-0"
                title="Add to list"
            >
                <List className="h-4 w-4" />
            </Button>

            {open && (
                <>
                    <div
                        className="fixed inset-0 z-40"
                        onClick={() => setOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-lg shadow-xl border border-slate-200 z-50 p-2">
                        <p className="text-xs font-semibold text-slate-500 px-2 py-1 uppercase">Add to list</p>

                        {lists.map((list) => (
                            <button
                                key={list.id}
                                onClick={() => handleAddToList(list.id)}
                                className="w-full text-left px-2 py-2 text-sm hover:bg-slate-100 rounded-md flex items-center gap-2"
                            >
                                <List className="h-4 w-4 text-slate-400" />
                                <span className="truncate">{list.name}</span>
                                <span className="text-xs text-slate-400 ml-auto">
                                    {list.items.length}
                                </span>
                            </button>
                        ))}

                        <div className="border-t border-slate-100 mt-2 pt-2">
                            <div className="flex gap-1">
                                <input
                                    type="text"
                                    value={newListName}
                                    onChange={(e) => setNewListName(e.target.value)}
                                    placeholder="New list..."
                                    className="flex-1 px-2 py-1 text-sm border rounded"
                                    onKeyDown={(e) => e.key === "Enter" && handleCreateAndAdd()}
                                />
                                <Button size="sm" onClick={handleCreateAndAdd} className="h-7 px-2">
                                    <Plus className="h-3 w-3" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

// Shopping List Detail Card with Add All to Cart
interface ShoppingListCardProps {
    list: ShoppingList;
    showActions?: boolean;
    className?: string;
}

export function ShoppingListCard({ list, showActions = true, className }: ShoppingListCardProps) {
    const { deleteList, duplicateList, removeFromList, updateQuantity } = useShoppingLists();
    const { addToCart } = useCart();
    const [products, setProducts] = useState<Map<number, Product>>(new Map());
    const [loading, setLoading] = useState(true);
    const [adding, setAdding] = useState(false);

    useEffect(() => {
        async function fetchProducts() {
            const productMap = new Map<number, Product>();

            // Assuming list.items already has product details populated via loadLists mapping
            // If not, we fetch. But let's rely on what we have or fetch if missing.
            // Our updated provider maps product info if available.

            for (const item of list.items) {
                if (item.product) {
                    productMap.set(item.productId, item.product);
                } else {
                    try {
                        const res = await api.getProduct(item.productId);
                        if (res.success && res.data) {
                            productMap.set(item.productId, res.data);
                        }
                    } catch (e) {
                        console.error(`Failed to fetch product ${item.productId}`, e);
                    }
                }
            }

            setProducts(productMap);
            setLoading(false);
        }

        fetchProducts();
    }, [list.items]);

    const handleAddAllToCart = async () => {
        setAdding(true);
        let added = 0;

        for (const item of list.items) {
            const product = products.get(item.productId);
            if (product) {
                addToCart(product, item.quantity);
                added++;
            }
        }

        setAdding(false);
        toast.success(`Added ${added} items to cart`);
    };

    const total = list.items.reduce((sum, item) => {
        const product = products.get(item.productId);
        return sum + (product?.our_price || 0) * item.quantity;
    }, 0);

    return (
        <Card className={className}>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="text-lg">{list.name}</CardTitle>
                    <p className="text-sm text-slate-500">
                        {list.items.length} item{list.items.length !== 1 ? "s" : ""} · {formatGBP(total)}
                    </p>
                </div>
                {showActions && (
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                duplicateList(list.id);
                                toast.success("List duplicated");
                            }}
                        >
                            <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                deleteList(list.id);
                                toast.success("List deleted");
                            }}
                            className="text-red-500 hover:text-red-600"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                )}
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="animate-pulse flex gap-3">
                                <div className="w-12 h-12 bg-slate-100 rounded" />
                                <div className="flex-1 space-y-2">
                                    <div className="h-4 bg-slate-100 rounded w-3/4" />
                                    <div className="h-3 bg-slate-100 rounded w-1/2" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <>
                        <div className="space-y-3 mb-4">
                            {list.items.map((item) => {
                                const product = products.get(item.productId);

                                return (
                                    <div key={item.productId} className="flex items-center gap-3 p-2 rounded-lg bg-slate-50">
                                        <div className="w-12 h-12 rounded bg-white flex items-center justify-center border">
                                            {product?.image_url ? (
                                                <img src={product.image_url} alt={product.name} className="w-full h-full object-cover rounded" />
                                            ) : (
                                                <Package className="h-5 w-5 text-slate-400" />
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-sm text-slate-900 truncate">
                                                {product?.name || "Loading..."}
                                            </p>
                                            {product && (
                                                <p className="text-xs text-slate-500">
                                                    {formatGBP(product.our_price)} each
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                value={item.quantity}
                                                onChange={(e) => updateQuantity(list.id, item.productId, parseInt(e.target.value) || 0)}
                                                min="1"
                                                className="w-16 px-2 py-1 text-center border rounded text-sm"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeFromList(list.id, item.productId)}
                                                className="h-8 w-8 p-0 text-red-500"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {list.items.length > 0 && (
                            <Button
                                className="w-full"
                                onClick={handleAddAllToCart}
                                disabled={adding}
                            >
                                <ShoppingCart className="h-4 w-4 mr-2" />
                                {adding ? "Adding..." : `Add All to Cart (${formatGBP(total)})`}
                            </Button>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}
