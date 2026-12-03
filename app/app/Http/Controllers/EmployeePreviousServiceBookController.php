<?php

namespace App\Http\Controllers;

use App\Models\EmployeePreviousServiceBook;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Validator;
use Yajra\DataTables\Facades\DataTables;

class EmployeePreviousServiceBookController extends Controller
{
    /** public folder (public/uploads/previous_service_books) */
    private const UPLOAD_DIR = 'uploads/previous_service_books';

    /**
     * Admin-only permission: only roles 1 (admin) and 3 (college admin) can upload / edit / delete.
     * role_users_id = 2 is EMPLOYEE — not allowed to modify service books.
     */
    private function canManage($employee): bool
    {
        $user = Auth::user();
        if (!$user) {
            return false;
        }

        $employeeId = is_object($employee) ? $employee->id : $employee;

        return in_array($user->role_users_id, [1, 3])
            || $user->id == $employeeId
            || $user->can('modify-details-employee')
            || $user->can('store-details-employee');
    }

    /**
     * View/download permission: admin OR the employee themselves.
     */
    private function canView($employee): bool
    {
        $user = Auth::user();
        if (!$user) {
            return false;
        }

        $employeeId = is_object($employee) ? $employee->id : $employee;

        return in_array($user->role_users_id, [1, 3]) || $user->id == $employeeId || $user->can('modify-details-employee') || $user->can('view-details-employee');
    }

    private function formatDate($date, $format = 'd-m-Y')
    {
        return $date ? Carbon::parse($date)->format($format) : null;
    }

    /* ---------------------------------------------------------------
     | 1. Summary card  ->  route: previous_service_books.summary
     --------------------------------------------------------------- */
    public function summary($employee)
    {
        $employeeId = is_object($employee) ? $employee->id : $employee;

        $book = EmployeePreviousServiceBook::where('employee_id', $employeeId)
            ->latest('id')
            ->first();

        return response()->json([
            'service_book' => $book ? [
                'id'        => $book->id,
                'book_date' => $this->formatDate($book->book_date),
                'book_file' => $book->book_file,
            ] : null,
        ]);
    }

    /* ---------------------------------------------------------------
     | 2. DataTable  ->  route: previous_service_books.show
     --------------------------------------------------------------- */
    public function show($employee)
    {
        $employeeId = is_object($employee) ? $employee->id : $employee;

        $query = EmployeePreviousServiceBook::where('employee_id', $employeeId)
            ->orderBy('id', 'desc');

        return DataTables::of($query)
            ->addColumn('document_name', function ($row) {
                return __('Previous Service Book (पूर्व सेवा पुस्तिका)');
            })
            ->editColumn('book_date', function ($row) {
                return $this->formatDate($row->book_date) ?: '-';
            })
            // Attached File: View + Download buttons
            ->editColumn('book_file', function ($row) {
                if (empty($row->book_file)) {
                    return '<span class="badge badge-light border text-muted px-2 py-1" style="font-size: 11px;"><i class="fa fa-times-circle mr-1"></i> ' . __('No File') . '</span>';
                }

                $viewUrl     = asset(self::UPLOAD_DIR . '/' . $row->book_file);
                $downloadUrl = route('previous_service_books.download', $row->id);

                return '<div class="attached-file-btn-group d-inline-flex align-items-center" style="gap: 10px; white-space: nowrap;">'
                    . '<a href="' . e($viewUrl) . '" target="_blank" class="btn btn-sm btn-attached-view" style="padding: 5px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; text-decoration: none;" title="' . __('View File') . '"><i class="fa fa-file-pdf-o text-danger"></i> <span>' . __('View') . '</span></a>'
                    . '<a href="' . e($downloadUrl) . '" class="btn btn-sm btn-attached-download" style="padding: 5px 12px; border-radius: 6px; font-size: 12px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; text-decoration: none;" title="' . __('Download File') . '"><i class="fa fa-download text-purple"></i> <span>' . __('Download') . '</span></a>'
                    . '</div>';
            })
            // Status badge
            ->addColumn('status', function ($row) {
                return '<span class="badge" style="background:#D1FAE5; color:#047857; padding:5px 10px; border-radius:20px; font-weight: 600;"><i class="fa fa-check-circle mr-1"></i> ' . __('Active') . '</span>';
            })
            // Edit + Delete buttons — only for admin roles or authorized users
            ->addColumn('action', function ($row) use ($employeeId) {
                $user = Auth::user();
                $canManage = $user && (
                    in_array($user->role_users_id, [1, 3]) ||
                    $user->id == $employeeId ||
                    $user->can('modify-details-employee') ||
                    $user->can('store-details-employee')
                );

                if (!$canManage) {
                    // Employee: no action buttons
                    return '<span class="text-muted" style="font-size:12px;">—</span>';
                }

                $button = '<div class="d-inline-flex align-items-center justify-content-center" style="gap: 6px; white-space: nowrap;">';
                $button .= '<button type="button" name="edit" id="' . $row->id . '" class="previous_service_book_edit btn btn-primary btn-sm" style="padding: 5px 10px; border-radius: 6px; font-size: 12px; cursor: pointer;" title="' . __('Edit') . '"><i class="fa fa-pencil" style="pointer-events: none;"></i></button>';
                $button .= '<button type="button" name="delete" id="' . $row->id . '" class="previous_service_book_delete btn btn-danger btn-sm" style="padding: 5px 10px; border-radius: 6px; font-size: 12px; cursor: pointer;" title="' . __('Delete') . '"><i class="fa fa-trash" style="pointer-events: none;"></i></button>';
                $button .= '</div>';
                return $button;
            })
            ->rawColumns(['book_file', 'status', 'action', 'document_name'])
            ->make(true);
    }

    /* ---------------------------------------------------------------
     | 3. Store (Add)  ->  route: previous_service_books.store
     --------------------------------------------------------------- */
    public function store(Request $request, $employeeId)
    {
        if (!$this->canManage($employeeId)) {
            return response()->json(['error' => __('You are not authorized')]);
        }

        $validator = Validator::make($request->all(), [
            'book_date' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $fileName = null;
        $file = $request->file('book_file') ?? $request->file('file') ?? $request->file('previous_service_book');

        if ($file) {
            // Check PHP upload error (e.g. server upload limit reached)
            if (!$file->isValid()) {
                $errorCode = $file->getError();
                $serverLimit = ini_get('upload_max_filesize') ?: '2M';
                if ($errorCode == UPLOAD_ERR_INI_SIZE || $errorCode == UPLOAD_ERR_FORM_SIZE) {
                    return response()->json([
                        'error' => "फ़ाइल का आकार सर्वर की अनुमति सीमा ({$serverLimit}) से बड़ा है। कृपया {$serverLimit} से छोटी फ़ाइल चुनें या सर्वर पर upload_max_filesize बढ़ाएँ। (File exceeds server limit of {$serverLimit})."
                    ]);
                }
                return response()->json([
                    'error' => 'फ़ाइल अपलोड विफल रही: ' . $file->getErrorMessage() . " (Error Code: {$errorCode})"
                ]);
            }

            // Extension check
            $extension = strtolower($file->getClientOriginalExtension());
            $allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'];
            if (!in_array($extension, $allowedExtensions)) {
                return response()->json(['error' => __('Only PDF, JPG, PNG, DOC, DOCX files are allowed.')]);
            }

            // Size check (10MB limit in application)
            if ($file->getSize() > 10 * 1024 * 1024) {
                return response()->json(['error' => __('The file may not be greater than 10 MB.')]);
            }

            try {
                $fileName = $this->uploadFile($file, $employeeId);
            } catch (\Exception $e) {
                return response()->json(['error' => 'फ़ाइल सहेजने में विफल: ' . $e->getMessage()]);
            }
        }

        EmployeePreviousServiceBook::create([
            'employee_id' => $employeeId,
            'book_date'   => $request->book_date ?: null,
            'book_file'   => $fileName,
        ]);

        return response()->json(['success' => __('Data Added successfully.')]);
    }

    /* ---------------------------------------------------------------
     | 4. Edit (form data lana)  ->  GET previous_service_books/{id}/edit
     --------------------------------------------------------------- */
    public function edit($id)
    {
        $book = EmployeePreviousServiceBook::findOrFail($id);

        if (!$this->canManage($book->employee_id)) {
            return response()->json(['error' => __('You are not authorized')], 403);
        }

        return response()->json([
            'data' => [
                'id'        => $book->id,
                'book_date' => $this->formatDate($book->book_date, 'Y-m-d'),
                'book_file' => $book->book_file,
            ],
        ]);
    }

    /* ---------------------------------------------------------------
     | 5. Update  ->  route: previous_service_books.update
     --------------------------------------------------------------- */
    public function update(Request $request)
    {
        $book = EmployeePreviousServiceBook::find($request->hidden_id);

        if (!$book) {
            return response()->json(['error' => 'Record not found.']);
        }

        if (!$this->canManage($book->employee_id)) {
            return response()->json(['error' => __('You are not authorized')]);
        }

        $validator = Validator::make($request->all(), [
            'book_date' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $book->book_date = $request->book_date ?: null;

        $file = $request->file('book_file') ?? $request->file('file') ?? $request->file('previous_service_book');
        if ($file) {
            if (!$file->isValid()) {
                $errorCode = $file->getError();
                $serverLimit = ini_get('upload_max_filesize') ?: '2M';
                if ($errorCode == UPLOAD_ERR_INI_SIZE || $errorCode == UPLOAD_ERR_FORM_SIZE) {
                    return response()->json([
                        'error' => "फ़ाइल का आकार सर्वर की अनुमति सीमा ({$serverLimit}) से बड़ा है। कृपया {$serverLimit} से छोटी फ़ाइल चुनें या सर्वर पर upload_max_filesize बढ़ाएँ। (File exceeds server limit of {$serverLimit})."
                    ]);
                }
                return response()->json([
                    'error' => 'फ़ाइल अपलोड विफल रही: ' . $file->getErrorMessage() . " (Error Code: {$errorCode})"
                ]);
            }

            $extension = strtolower($file->getClientOriginalExtension());
            $allowedExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'];
            if (!in_array($extension, $allowedExtensions)) {
                return response()->json(['error' => __('Only PDF, JPG, PNG, DOC, DOCX files are allowed.')]);
            }

            if ($file->getSize() > 10 * 1024 * 1024) {
                return response()->json(['error' => __('The file may not be greater than 10 MB.')]);
            }

            try {
                $this->deleteFile($book->book_file);
                $book->book_file = $this->uploadFile($file, $book->employee_id);
            } catch (\Exception $e) {
                return response()->json(['error' => 'फ़ाइल सहेजने में विफल: ' . $e->getMessage()]);
            }
        }

        $book->save();

        return response()->json(['success' => __('Data is successfully updated')]);
    }

    /* ---------------------------------------------------------------
     | 6. Delete  ->  GET previous_service_books/{id}/delete
     --------------------------------------------------------------- */
    public function destroy($id)
    {
        $book = EmployeePreviousServiceBook::find($id);

        if (!$book) {
            return response()->json(['error' => 'Record not found.']);
        }

        if (!$this->canManage($book->employee_id)) {
            return response()->json(['error' => __('You are not authorized')]);
        }

        $this->deleteFile($book->book_file);
        $book->delete();

        return response()->json(['success' => __('Data is successfully deleted')]);
    }

    /* ---------------------------------------------------------------
     | 7. Download  ->  route: previous_service_books.download
     --------------------------------------------------------------- */
    public function download($id)
    {
        $book = EmployeePreviousServiceBook::findOrFail($id);
        $path = public_path(self::UPLOAD_DIR . '/' . $book->book_file);

        if (empty($book->book_file) || !File::exists($path)) {
            abort(404, 'File not found.');
        }

        return response()->download($path, $book->book_file);
    }

    /* ---------------------------------------------------------------
     | Helpers
     --------------------------------------------------------------- */
    private function uploadFile($file, $employeeId): string
    {
        $destinationPath = public_path(self::UPLOAD_DIR);
        if (!file_exists($destinationPath)) {
            @mkdir($destinationPath, 0777, true);
        }

        $extension = strtolower($file->getClientOriginalExtension());
        $cleanOriginalName = preg_replace('/[^a-zA-Z0-9._-]/', '_', pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME));
        $fileName = 'psb_' . $employeeId . '_' . time() . '_' . substr($cleanOriginalName, 0, 30) . '.' . $extension;

        $file->move($destinationPath, $fileName);

        // Ensure permissions on the uploaded file so web server can read/serve it
        @chmod($destinationPath . '/' . $fileName, 0644);

        return $fileName;
    }

    private function deleteFile(?string $fileName): void
    {
        if ($fileName) {
            $path = public_path(self::UPLOAD_DIR . '/' . $fileName);
            if (File::exists($path)) {
                File::delete($path);
            }
        }
    }
}