
"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { toast } from "@/hooks/use-toast"
import type { Attendee } from "@/lib/types"
import { BRANCHES } from "@/lib/types"
import { useAppContext } from "@/context/app-context"
import { Input } from "./ui/input"
import { useEffect, useMemo } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"

const departmentEnum = z.enum(['ADM', 'HR', 'CSCons', 'PCM', 'IT', 'FN', 'ACC', 'PCD', 'Audit', 'DOM', 'CSCarbon', 'HSES']);

const addAttendeeFormSchema = z.object({
  name: z.string().min(1, "Attendee name is required."),
  mobile: z.string().min(1, "Mobile phone is required."),
  department: departmentEnum,
  imageUrl: z.string().url("Please enter a valid image URL.").optional().or(z.literal('')),
  email: z.string().email("Please enter a valid email address.").optional().or(z.literal('')),
  status: z.enum(['Active', 'Inactive']),
  branch: z.string().min(1, "Branch selection is required."),
})

type AddAttendeeFormValues = z.infer<typeof addAttendeeFormSchema>

type AddAttendeeFormProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onAttendeeAdded: (attendee: Omit<Attendee, 'id'>) => void
  onAttendeeEdited: (attendee: Attendee) => void
  attendee: Attendee | null
  allAttendees: Attendee[]
}

export function AddAttendeeForm({ isOpen, onOpenChange, onAttendeeAdded, onAttendeeEdited, attendee, allAttendees }: AddAttendeeFormProps) {
  const { userBranch } = useAppContext();
  const formSchemaWithRefine = useMemo(() => addAttendeeFormSchema.refine(
    (data) => {
      const isDuplicate = allAttendees.some(
        (a) => a.name.toLowerCase() === data.name.toLowerCase() && a.id !== attendee?.id
      );
      return !isDuplicate;
    },
    {
      message: "An attendee with this name already exists.",
      path: ["name"],
    }
  ), [allAttendees, attendee]);

  const form = useForm<AddAttendeeFormValues>({
    resolver: zodResolver(formSchemaWithRefine),
    defaultValues: {
      name: "",
      mobile: "",
      email: "",
      status: "Active",
      department: "ADM",
      imageUrl: "",
      branch: "HQ",
    }
  })

  const isEditMode = !!attendee;

  useEffect(() => {
    if (isOpen) {
        if (isEditMode && attendee) {
            form.reset({ 
              ...attendee, 
              email: attendee.email || '', 
              status: attendee.status || 'Active',
              department: (attendee.department as any) || 'ADM',
              imageUrl: attendee.imageUrl || '',
              branch: attendee.branch || "HQ",
            });
        } else {
            form.reset({
                name: "",
                mobile: "",
                email: "",
                status: "Active",
                department: "ADM",
                imageUrl: "",
                branch: userBranch || "HQ",
            });
        }
    }
  }, [isOpen, isEditMode, attendee, form, userBranch]);

  async function onSubmit(data: AddAttendeeFormValues) {
    try {
        const dataWithDefaultImage = {
            ...data,
            imageUrl: data.imageUrl || "https://placehold.co/100x100.png",
        };

        if (isEditMode && attendee) {
            onAttendeeEdited({ ...attendee, ...dataWithDefaultImage });
            toast({
                title: "Attendee Updated",
                description: `${data.name}'s details have been updated.`,
            });
        } else {
            onAttendeeAdded(dataWithDefaultImage);
            toast({
                title: "Attendee Added",
                description: `${data.name} has been added.`,
            });
        }
        onOpenChange(false);
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to ${isEditMode ? 'update' : 'add'} the attendee. Please try again.`,
        });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'ແກ້ໄຂຜູ້ເດີນທາງ' : 'ເພີ່ມຜູ້ເດີນທາງໃໝ່'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ຊື່ຜູ້ເດີນທາງ</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Jane Smith" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="mobile"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ເບີໂທ</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 123-456-7890" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Department</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a department" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {departmentEnum.options.map(dep => <SelectItem key={dep} value={dep}>{dep}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://placehold.co/100x100.png" {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. attendee@example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="branch"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Branch (ສາຂາ)</FormLabel>
                  <Select 
                    onValueChange={field.onChange} 
                    value={field.value} 
                    disabled={userBranch !== "HQ"}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select branch" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BRANCHES.map((b) => (
                        <SelectItem key={b} value={b}>{b}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ສະຖານະ</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
                <DialogClose asChild>
                    <Button type="button" variant="ghost">ຍົກເລີກ</Button>
                </DialogClose>
                <Button type="submit">{isEditMode ? 'ບັນທຶກ' : 'ເພີ່ມຜູ້ເດີນທາງ'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
