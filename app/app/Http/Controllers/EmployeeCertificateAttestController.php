<?php

namespace App\Http\Controllers;

use App\Models\Employee;
use Illuminate\Http\Request;
use App\Models\EmployeeCertificateAttest;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Validator;

class EmployeeCertificateAttestController extends Controller
{
    /**
     * 📝 Save or Update Certificate Details
     */
    public function saveEmployeeCertificate(Employee $employee, Request $request)
    {
        // ✅ 1. Validate Request with Conditional File Requirement
        $validate = Validator::make($request->all(), [
            'category_id' => 'required|exists:category,id',
            'sub_category_id' => 'nullable|exists:subcategory,id',
            'category_file' => 'nullable|mimes:jpeg,jpg,png|max:2048',
            'sub_category_file' => 'nullable|mimes:jpeg,jpg,png|max:2048',
        ]);

        // ❌ 2. Return Validation Errors if any
        if ($validate->fails()) {
            return response()->json(['error' => $validate->errors()->all()]);
        }

        // 🛑 3. Custom File Requirement Conditions
        $errors = [];

        // ✔️ Category File is required if category_id is not 4 (General)
        if ($request->category_id != 1 && !$request->hasFile('category_file')) {
            $errors[] = 'Category file is required when category is not General.';
        }

        // ✔️ Subcategory File is required if sub_category_id is not 5 (None)
        if ($request->sub_category_id != 3 && !$request->hasFile('sub_category_file')) {
            $errors[] = 'Subcategory file is required when subcategory is not None.';
        }

        // ❌ Return Custom Validation Errors
        if (!empty($errors)) {
            return response()->json(['error' => $errors]);
        }

        // 🔎 4. Check if Certificate Already Exists
        $certificate = EmployeeCertificateAttest::where('employee_id', $employee->id)->first();

        // 🗂️ 5. Prepare Data for Insert/Update
        $data = [
            'employee_id' => $employee->id,
            'category_id' => $request->category_id,
            'sub_category_id' => $request->sub_category_id === 'none' ? null : $request->sub_category_id,
        ];

        // 📂 6. Handle File Uploads and Delete Old Files if Needed
        $data['category_file'] = $this->handleFileUpload($request, 'category_file', $certificate?->category_file, 'category_files');
        $data['sub_category_file'] = $this->handleFileUpload($request, 'sub_category_file', $certificate?->sub_category_file, 'subcategory_files');

        // 🚨 7. Handle Special Conditions for Deleting Files if Category or Subcategory Matches
        if ($request->category_id == 1) {
            // ❌ Delete category file if category = 4
            $this->deleteFile($certificate?->category_file);
            $data['category_file'] = null;

            // ❌ Delete subcategory file if sub_category_id is 5 (None)
            if ($request->sub_category_id == 3) {
                $this->deleteFile($certificate?->sub_category_file);
                $data['sub_category_file'] = null;
            }
        } elseif ($request->sub_category_id == 3) {
            // ❌ Delete subcategory file if subcategory = 5
            $this->deleteFile($certificate?->sub_category_file);
            $data['sub_category_file'] = null;
        }

        // 💾 8. Save or Update Certificate
        $certificate ? $certificate->update($data) : EmployeeCertificateAttest::create($data);

        // 🎉 9. Return Success Response
        return response()->json(['success' => $certificate ? 'Certificate Updated Successfully' : 'Certificate Saved Successfully']);
    }

    /**
     * 📂 Handle File Upload and Delete Old File if Exists
     *
     * @param Request $request
     * @param string $fileKey
     * @param string|null $existingFile
     * @param string $folder
     * @return string|null
     */
    private function handleFileUpload($request, $fileKey, $existingFile, $folder)
    {
        // ✅ Check if File is Uploaded
        if ($request->hasFile($fileKey)) {
            // ❌ Delete Old File if Exists
            $this->deleteFile($existingFile);

            // 📤 Move New File to Public Folder
            $file = $request->file($fileKey);
            $fileName = time() . '_' . $fileKey . '.' . $file->getClientOriginalExtension();
            $file->move(public_path("uploads/{$folder}"), $fileName);

            // 📚 Return File Path for Storage
            return "uploads/{$folder}/" . $fileName;
        }

        // 🔁 Return Existing File if No New Upload
        return $existingFile;
    }

    /**
     * ❌ Delete File if Exists
     *
     * @param string|null $filePath
     */
    private function deleteFile($filePath)
    {
        // ✅ Check if File Exists and Delete
        if ($filePath && file_exists(public_path($filePath))) {
            unlink(public_path($filePath));
        }
    }
}
