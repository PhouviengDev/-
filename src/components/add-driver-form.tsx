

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
import type { Driver } from "@/lib/types"
import { BRANCHES } from "@/lib/types"
import { useAppContext } from "@/context/app-context"
import { Input } from "./ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { useEffect } from "react"

const addDriverFormSchema = z.object({
  name: z.string().min(1, "Driver name is required."),
  mobile: z.string().min(1, "Mobile phone is required."),
  email: z.string().email("Please enter a valid email address."),
  imageUrl: z.string().url("Please enter a valid image URL."),
  status: z.enum(['Available', 'Take leave', 'On trip province']),
  branch: z.string().min(1, "Branch selection is required."),
})

type AddDriverFormValues = z.infer<typeof addDriverFormSchema>

type AddDriverFormProps = {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onDriverAdded: (driver: Omit<Driver, 'id' | 'uid'>) => void
  onDriverEdited: (driver: Driver) => void
  driver: Driver | null
}

export function AddDriverForm({ isOpen, onOpenChange, onDriverAdded, onDriverEdited, driver }: AddDriverFormProps) {
  const { userBranch } = useAppContext();
  const form = useForm<AddDriverFormValues>({
    resolver: zodResolver(addDriverFormSchema),
    defaultValues: {
      name: "",
      mobile: "",
      email: "",
      imageUrl: "https://placehold.co/100x100.png",
      status: "Available",
      branch: "HQ",
    }
  })

  const isEditMode = !!driver;

  useEffect(() => {
    if (isOpen) {
        const defaultFormValues = {
            name: "",
            mobile: "",
            email: "",
            imageUrl: "https://placehold.co/100x100.png",
            status: "Available" as const,
            branch: userBranch || "HQ",
        };

        if (isEditMode && driver) {
            form.reset({
                ...defaultFormValues,
                ...driver,
                email: driver.email || "", 
                branch: driver.branch || "HQ",
                status: ((driver.status === 'Ongoing' || driver.status === 'Approved') ? 'Available' : driver.status) as any,
            });
        } else {
            form.reset(defaultFormValues);
        }
    }
  }, [isOpen, isEditMode, driver, form, userBranch]);

  async function onSubmit(data: AddDriverFormValues) {
    try {
        if (isEditMode && driver) {
            onDriverEdited({ ...driver, ...data });
            toast({
                title: "Driver Updated",
                description: `${data.name}'s details have been updated.`,
            });
        } else {
            onDriverAdded(data);
            toast({
                title: "Driver Added",
                description: `${data.name} has been added to the team.`,
            });
        }
        onOpenChange(false);
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Error",
            description: `Failed to ${isEditMode ? 'update' : 'add'} the driver. Please try again.`,
        });
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditMode ? 'Edit Driver' : 'Add New Driver'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. John Doe" {...field} />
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
                  <FormLabel>Mobile Phone</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. 123-456-7890" {...field} />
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
                    <Input placeholder="e.g. driver@example.com" {...field} />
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
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Image URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://placehold.co/100x100.png" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Available">ຫວ່າງ</SelectItem>
                      <SelectItem value="Take leave">ລາພັກ</SelectItem>
                      <SelectItem value="On trip province">ເດີນທາງຕ່າງແຂວງ</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
                <DialogClose asChild>
                    <Button type="button" variant="ghost">Cancel</Button>
                </DialogClose>
                <Button type="submit">{isEditMode ? 'Save Changes' : 'Add Driver'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
