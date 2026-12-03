<?php

namespace App\Http\Controllers;
use App\Models\subCategory;
use Illuminate\Support\Facades\Validator;

use Illuminate\Http\Request;

class subCategoryController extends Controller
{
    public function index()
    {
        if (request()->ajax()) {
            return datatables()->of(subcategory::get())
                ->setRowId(function ($subcategory) {
                    return $subcategory->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-subcategory')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-subcategory')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.subcategory.index');
    }
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required',
            'status' => 'required',
            
        ]);

        if ($validator->fails())
        {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

        $subcategory = subcategory::create($request->all());

        return response()->json(['success' => 'subcategory added successfully']);
    }

    public function edit($id)
    {
        $subcategory = subcategory::find($id);
        return response()->json(['data' => $subcategory]);
    }

    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required',
            'status' => 'required',
        ]);

        if ($validator->fails())
        {
            return response()->json(['errors' => $validator->errors()->all()]);
        }

      subcategory::whereId($request->hidden_id)->update([
        'name' => $request->name,
        'status' => $request->status
    ]);


        return response()->json(['success' => 'subcategory updated successfully']);
    }


    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }

        $logged_user = auth()->user();

        if ($logged_user->can('delete-subcategory')) {
            subcategory::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);

        }

        return response()->json(['success' => __('You are not authorized')]);

    }


    public function delete_by_selection(Request $request)
    {
       
        $logged_user = auth()->user();

        if ($logged_user->can('delete-subcategory')) {

            $subcategory_id = $request['subcategoryIdArray'];
            $subcategory = subcategory::whereIntegerInRaw('id', $subcategory_id);

            if ($subcategory->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => trans('file.Institute/College/University')])]);
            } else {
                return response()->json(['error' => 'Error,selected users can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }

}
