"use client";

import { useEffect, useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/shared/spinner";
import { adminFetch, adminPatch, adminCreate, adminDelete } from "@/lib/services/admin";
import { Heart, Plus, Pencil, Trash2 } from "lucide-react";
import type { Charity } from "@/types/database";

const emptyForm = { name: "", description: "", website_url: "", is_active: true };

export function CharityManagement() {
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Charity | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminFetch("charities").then(({ charities }) => setCharities(charities)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const openAdd = () => { setEditId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (c: Charity) => { setEditId(c.id); setForm({ name: c.name, description: c.description || "", website_url: c.website_url || "", is_active: c.is_active }); setDialogOpen(true); };

  const save = async () => {
    if (!form.name) return;
    setSaving(true);
    try {
      if (editId) {
        const { charity } = await adminPatch("charities", editId, form);
        setCharities((prev) => prev.map((c) => c.id === editId ? charity : c));
      } else {
        const { charity } = await adminCreate("charities", form);
        setCharities((prev) => [charity, ...prev]);
      }
      setDialogOpen(false);
    } catch {} finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminDelete("charities", deleteTarget.id);
      setCharities((prev) => prev.filter((c) => c.id !== deleteTarget.id));
    } catch {} finally { setDeleteTarget(null); }
  };

  const toggleActive = async (c: Charity) => {
    const updated = !c.is_active;
    try {
      await adminPatch("charities", c.id, { is_active: updated });
      setCharities((prev) => prev.map((x) => x.id === c.id ? { ...x, is_active: updated } : x));
    } catch {}
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner className="h-10 w-10" /></div>;

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-4">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 text-destructive" />
            <CardTitle className="text-lg">Charity Management</CardTitle>
            <Badge variant="secondary" className="ml-2">{charities.length}</Badge>
          </div>
          <Button size="sm" onClick={openAdd}><Plus className="h-4 w-4 mr-1" />Add Charity</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Total Raised</TableHead>
                <TableHead>Active</TableHead>
                <TableHead className="w-[100px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {charities.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">{c.description}</TableCell>
                  <TableCell className="font-semibold text-primary">${c.total_raised.toLocaleString()}</TableCell>
                  <TableCell><Switch checked={c.is_active} onCheckedChange={() => toggleActive(c)} /></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(c)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(c)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Charity" : "Add Charity"}</DialogTitle>
            <DialogDescription>{editId ? "Update charity details." : "Create a new charity."}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} /></div>
            <div className="space-y-2"><Label>Website URL</Label><Input value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} /></div>
            <div className="flex items-center justify-between"><Label>Active</Label><Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={save} disabled={!form.name || saving}>{saving ? "Saving..." : editId ? "Save" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Charity</DialogTitle>
            <DialogDescription>Delete &quot;{deleteTarget?.name}&quot;? This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
