"use client"

import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select"
import { 
  HelpCircle, 
  Lightbulb, 
  CheckCircle2, 
  AlertCircle 
} from "lucide-react"
import { FrameworkTemplate, FrameworkField } from "@/lib/goal-frameworks/templates"

interface GoalFormBuilderProps {
  framework: FrameworkTemplate
  data: Record<string, any>
  onUpdate: (data: Record<string, any>) => void
}

export function GoalFormBuilder({ framework, data, onUpdate }: GoalFormBuilderProps) {
  const [formData, setFormData] = useState<Record<string, any>>(data)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showExample, setShowExample] = useState<string | null>(null)

  useEffect(() => {
    onUpdate(formData)
  }, [formData, onUpdate])

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }))
    
    // Clear error when user starts typing
    if (errors[fieldId]) {
      setErrors(prev => ({ ...prev, [fieldId]: "" }))
    }
  }

  const validateField = (field: FrameworkField, value: any): string | null => {
    if (field.required && (!value || String(value).trim() === "")) {
      return `${field.label} is required`
    }

    if (field.validation) {
      const validation = field.validation
      
      if (field.type === 'number' && value) {
        const numValue = Number(value)
        if (validation.min !== undefined && numValue < validation.min) {
          return `${field.label} must be at least ${validation.min}`
        }
        if (validation.max !== undefined && numValue > validation.max) {
          return `${field.label} must be no more than ${validation.max}`
        }
      }
      
      if (validation.pattern && value) {
        const regex = new RegExp(validation.pattern)
        if (!regex.test(String(value))) {
          return `${field.label} format is invalid`
        }
      }
    }

    return null
  }

  const renderField = (field: FrameworkField) => {
    const value = formData[field.id] || ""
    const error = errors[field.id]
    const exampleData = framework.examples[0]?.data[field.id]

    return (
      <div key={field.id} className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor={field.id} className="text-sm font-medium">
            {field.label}
            {field.required && <span className="text-red-500 ml-1">*</span>}
          </Label>
          <div className="flex items-center gap-2">
            {field.helpText && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => setShowExample(showExample === field.id ? null : field.id)}
              >
                <HelpCircle className="h-3 w-3" />
              </Button>
            )}
            {exampleData && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => setShowExample(showExample === field.id ? null : field.id)}
              >
                <Lightbulb className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Field Input */}
        {field.type === 'text' && (
          <Input
            id={field.id}
            placeholder={field.placeholder}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            className={error ? "border-red-500" : ""}
          />
        )}

        {field.type === 'textarea' && (
          <Textarea
            id={field.id}
            placeholder={field.placeholder}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            className={`min-h-[100px] ${error ? "border-red-500" : ""}`}
          />
        )}

        {field.type === 'number' && (
          <Input
            id={field.id}
            type="number"
            placeholder={field.placeholder}
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            min={field.validation?.min}
            max={field.validation?.max}
            className={error ? "border-red-500" : ""}
          />
        )}

        {field.type === 'date' && (
          <Input
            id={field.id}
            type="date"
            value={value}
            onChange={(e) => handleFieldChange(field.id, e.target.value)}
            className={error ? "border-red-500" : ""}
          />
        )}

        {field.type === 'select' && field.options && (
          <Select
            value={value}
            onValueChange={(newValue) => handleFieldChange(field.id, newValue)}
          >
            <SelectTrigger className={error ? "border-red-500" : ""}>
              <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
            </SelectTrigger>
            <SelectContent>
              {field.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {field.type === 'multiselect' && field.options && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {field.options.map((option) => {
                const isSelected = Array.isArray(value) && value.includes(option.value)
                return (
                  <Badge
                    key={option.value}
                    variant={isSelected ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => {
                      const currentValues = Array.isArray(value) ? value : []
                      const newValues = isSelected
                        ? currentValues.filter(v => v !== option.value)
                        : [...currentValues, option.value]
                      handleFieldChange(field.id, newValues)
                    }}
                  >
                    {isSelected && <CheckCircle2 className="h-3 w-3 mr-1" />}
                    {option.label}
                  </Badge>
                )
              })}
            </div>
          </div>
        )}

        {/* Help Text */}
        {field.helpText && (
          <p className="text-xs text-muted-foreground">
            {field.helpText}
          </p>
        )}

        {/* Example */}
        {showExample === field.id && exampleData && (
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-3">
              <div className="flex items-start gap-2">
                <Lightbulb className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-blue-800 mb-1">Example:</p>
                  <p className="text-sm text-blue-700">{exampleData}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 text-sm text-red-600">
            <AlertCircle className="h-4 w-4" />
            <span>{error}</span>
          </div>
        )}
      </div>
    )
  }

  // Group fields into sections for better organization
  const renderFieldSections = () => {
    // For frameworks with many fields, group them logically
    if (framework.id === 'SMART') {
      return (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">SMART Criteria</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {framework.fields.map(renderField)}
            </CardContent>
          </Card>
        </div>
      )
    }

    if (framework.id === 'OKR') {
      const objectiveField = framework.fields.find(f => f.id === 'objective')
      const keyResultFields = framework.fields.filter(f => f.id.startsWith('keyResult'))
      const otherFields = framework.fields.filter(f => !f.id.startsWith('keyResult') && f.id !== 'objective')

      return (
        <div className="space-y-6">
          {objectiveField && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Objective</CardTitle>
              </CardHeader>
              <CardContent>
                {renderField(objectiveField)}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Key Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {keyResultFields.map(renderField)}
            </CardContent>
          </Card>

          {otherFields.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Additional Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {otherFields.map(renderField)}
              </CardContent>
            </Card>
          )}
        </div>
      )
    }

    // Default layout for other frameworks
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{framework.name} Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {framework.fields.map(renderField)}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Framework Info */}
      <div className="text-center space-y-2">
        <h2 className="text-xl font-semibold">Define Your {framework.name}</h2>
        <p className="text-muted-foreground">
          {framework.description}
        </p>
      </div>

      {/* Form Sections */}
      {renderFieldSections()}

      {/* Progress Indicator */}
      <Card className="bg-muted/50">
        <CardContent className="p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Completion Progress</span>
            <span className="text-muted-foreground">
              {framework.fields.filter(field => 
                field.required && formData[field.id]?.toString().trim()
              ).length} of {framework.fields.filter(field => field.required).length} required fields
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}