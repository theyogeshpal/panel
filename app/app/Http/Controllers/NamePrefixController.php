<?php

namespace App\Http\Controllers;

use App\Models\NamePrefix;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class NamePrefixController extends Controller
{
    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */

    public function index()
    {

        if (request()->ajax()) {
            return datatables()->of(NamePrefix::get())
                ->setRowId(function ($name_prefix) {
                    return $name_prefix->id;
                })
                ->addColumn('action', function ($data) {
                    $button = '';
                    if (auth()->user()->can('edit-name_prefix')) {
                        $button = '<button type="button" name="edit" id="' . $data->id . '" class="edit btn btn-primary btn-sm"><i class="dripicons-pencil"></i></button>';
                        $button .= '&nbsp;&nbsp;';
                    }
                    // if (auth()->user()->can('delete-name_prefix')) {
                    //     $button .= '<button type="button" name="delete" id="' . $data->id . '" class="delete btn btn-danger btn-sm"><i class="dripicons-trash"></i></button>';
                    // }
                    return $button;
                })
                ->rawColumns(['action'])
                ->make(true);
        }
        return view('organization.name_prefix.index');
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\Response
     */
    public function store(Request $request)
    {
        $logged_user = auth()->user();
        if ($logged_user->can('store-name-prefix')) {
            $validator = Validator::make(
                $request->only('prefix_name','status'),
                [
                    'prefix_name' => 'required|unique:name_prefixes,prefix_name',
                    'status' => 'required',

                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];

            $data['prefix_name'] = $request->prefix_name;
            $data['status'] = $request->status;

            NamePrefix::create($data);

            return response()->json(['success' => __('Data Added successfully.')]);
        }

        return response()->json(['success' => __('You are not authorized')]);

    }

    /**
     * Show the form for editing the specified resource.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function edit($id)
    {
        if (request()->ajax()) {
            $data = NamePrefix::findOrFail($id);
            return response()->json([
                'data' => $data,
            ]);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param \Illuminate\Http\Request $request
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function update(Request $request)
    {
        $logged_user = auth()->user();

        if ($logged_user->can('edit-name-prefix')) {
            $id = $request->hidden_id;

            $validator = Validator::make(
                $request->only('prefix_name','status'),
                [
                    'prefix_name' => 'required|unique:name_prefixes,prefix_name,' . $id,
                    'status' => 'required',
                ]
            );


            if ($validator->fails()) {
                return response()->json(['errors' => $validator->errors()->all()]);
            }


            $data = [];
            $data['prefix_name'] = $request->prefix_name;
            $data['status'] = $request->status;

            NamePrefix::whereId($id)->update($data);

            return response()->json(['success' => __('Data is successfully updated')]);
        } else {
            return response()->json(['success' => __('You are not authorized')]);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param int $id
     * @return \Illuminate\Http\Response
     */
    public function destroy($id)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-name-prefix')) {
            NamePrefix::whereId($id)->delete();
            return response()->json(['success' => __('Data is successfully deleted')]);

        }
        return response()->json(['success' => __('You are not authorized')]);
    }

    public function delete_by_selection(Request $request)
    {
        if (!env('USER_VERIFIED')) {
            return response()->json(['error' => 'This feature is disabled for demo!']);
        }
        $logged_user = auth()->user();

        if ($logged_user->can('delete-name-prefix')) {

            $name_prefix_id = $request['namePrefixIdArray'];
            $name_prefix = NamePrefix::whereIntegerInRaw('id', $name_prefix_id);
            if ($name_prefix->delete()) {
                return response()->json(['success' => __('Multi Delete', ['key' => __('Name Prefix')])]);
            } else {
                return response()->json(['error' => 'Error selected name prefix can not be deleted']);
            }
        }
        return response()->json(['success' => __('You are not authorized')]);
    }
}
